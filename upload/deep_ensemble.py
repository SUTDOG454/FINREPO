"""
deep_ensemble.py
================
Deep Learning Ensemble for the AFE (Astrological Financial Engine) v4.0+.

Consumes:
  1. Raw signal time series (astro signals + technical indicators, e.g. from
     quantjourney-ti / Bradley Siderograph / compute_features.py)
  2. The GA-optimized weight matrix produced by ga_optimizer.py

...and produces, per asset, a learned probability/return forecast that is
blended with the GA's linear conviction score in an ensemble head. This
gives you two independently-trained views of the same feature set:
  - GA linear view:        interpretable, fast, walk-forward validated
  - Transformer view:      captures nonlinear/sequential interaction effects

Architecture
------------
  Input sequence: (batch, seq_len, n_features)   where n_features =
      n_signals + 1 (GA composite score appended as an extra channel)
  -> Linear input projection to d_model
  -> Learned positional encoding
  -> TransformerEncoder (multi-head self-attention, N layers)
  -> Mean-pool over sequence
  -> MLP head -> per-asset logit (probability of positive forward return)

Ensemble fusion:
  final_score[asset] = ensemble_weight * sigmoid(transformer_logit[asset])
                        + (1 - ensemble_weight) * ga_conviction[asset]
  where ensemble_weight is itself a learned scalar (or per-asset vector),
  optimized jointly with the transformer via backprop.

All external deps are wrapped in try/except so this file degrades
gracefully (clear error message) rather than crashing on import in an
environment where torch isn't installed.
"""

from __future__ import annotations

import json
import math
import time
import dataclasses
from pathlib import Path
from typing import Optional

import numpy as np

try:
    import torch
    import torch.nn as nn
    from torch.utils.data import Dataset, DataLoader
    _TORCH_AVAILABLE = True
except ImportError:
    _TORCH_AVAILABLE = False


def _require_torch():
    if not _TORCH_AVAILABLE:
        raise ImportError(
            "PyTorch is required for deep_ensemble.py. Install with:\n"
            "  pip install torch --break-system-packages\n"
            "(CPU wheel is sufficient; no GPU required for this model size.)"
        )


# --------------------------------------------------------------------------
# Config
# --------------------------------------------------------------------------

@dataclasses.dataclass
class EnsembleConfig:
    seq_len: int = 20          # lookback window fed to the transformer
    d_model: int = 64
    n_heads: int = 4
    n_layers: int = 3
    dim_feedforward: int = 128
    dropout: float = 0.1
    batch_size: int = 64
    epochs: int = 30
    lr: float = 1e-3
    weight_decay: float = 1e-5
    val_frac: float = 0.2
    seed: int = 13
    device: str = "cpu"


# --------------------------------------------------------------------------
# Dataset
# --------------------------------------------------------------------------

class SequenceDataset:
    """Builds sliding windows of (signals + GA composite score) -> next-period
    per-asset direction label. Implemented lazily so it only requires torch
    at construction time (not at import time)."""

    def __init__(self, signals: np.ndarray, ga_composite: np.ndarray,
                 returns: np.ndarray, seq_len: int):
        _require_torch()
        # signals: (T, S), ga_composite: (T, A), returns: (T, A)
        T = signals.shape[0]
        features = np.concatenate([
            np.repeat(signals[:, None, :], ga_composite.shape[1], axis=1),  # (T, A, S)
            ga_composite[:, :, None],                                       # (T, A, 1)
        ], axis=2)  # (T, A, S+1)

        X, y_reg, y_cls, ga_at_t = [], [], [], []
        for t in range(seq_len, T):
            X.append(features[t - seq_len:t])       # (seq_len, A, S+1)
            y_reg.append(returns[t])                  # (A,)
            y_cls.append((returns[t] > 0).astype(np.float32))
            ga_at_t.append(ga_composite[t])           # (A,)

        self.X = np.stack(X)                # (N, seq_len, A, S+1)
        self.y_reg = np.stack(y_reg)         # (N, A)
        self.y_cls = np.stack(y_cls)         # (N, A)
        self.ga_at_t = np.stack(ga_at_t)     # (N, A)
        self.n_assets = ga_composite.shape[1]
        self.n_features = features.shape[2]

    def torch_tensors(self, device: str):
        t = lambda a: torch.tensor(a, dtype=torch.float32, device=device)
        return t(self.X), t(self.y_reg), t(self.y_cls), t(self.ga_at_t)


# --------------------------------------------------------------------------
# Model
# --------------------------------------------------------------------------

class PositionalEncoding(nn.Module if _TORCH_AVAILABLE else object):
    def __init__(self, d_model: int, max_len: int = 512):
        _require_torch()
        super().__init__()
        pe = torch.zeros(max_len, d_model)
        position = torch.arange(0, max_len, dtype=torch.float32).unsqueeze(1)
        div_term = torch.exp(torch.arange(0, d_model, 2).float() * (-math.log(10000.0) / d_model))
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        self.register_buffer("pe", pe.unsqueeze(0))

    def forward(self, x):
        return x + self.pe[:, :x.size(1)]


class AFETransformerEnsemble(nn.Module if _TORCH_AVAILABLE else object):
    """
    Per-asset transformer that shares weights across assets (asset identity
    passed in as a learned embedding), so the model generalizes across the
    combined universe rather than fitting one network per ticker.
    """

    def __init__(self, n_features: int, n_assets: int, cfg: EnsembleConfig):
        _require_torch()
        super().__init__()
        self.cfg = cfg
        self.input_proj = nn.Linear(n_features, cfg.d_model)
        self.asset_embed = nn.Embedding(n_assets, cfg.d_model)
        self.pos_encoding = PositionalEncoding(cfg.d_model, max_len=cfg.seq_len + 1)

        encoder_layer = nn.TransformerEncoderLayer(
            d_model=cfg.d_model, nhead=cfg.n_heads,
            dim_feedforward=cfg.dim_feedforward, dropout=cfg.dropout,
            batch_first=True,
        )
        self.encoder = nn.TransformerEncoder(encoder_layer, num_layers=cfg.n_layers)

        self.head = nn.Sequential(
            nn.Linear(cfg.d_model, cfg.d_model // 2),
            nn.ReLU(),
            nn.Dropout(cfg.dropout),
            nn.Linear(cfg.d_model // 2, 1),
        )
        # learned per-asset ensemble blend weight (sigmoid-bounded to [0, 1])
        self.ensemble_logit = nn.Parameter(torch.zeros(n_assets))

    def forward(self, x, asset_idx):
        """
        x: (batch, seq_len, n_features) for ONE asset (asset_idx: scalar or (batch,))
        Returns: transformer_logit (batch,), ensemble_weight (batch,)
        """
        h = self.input_proj(x)  # (batch, seq_len, d_model)
        asset_e = self.asset_embed(asset_idx).unsqueeze(1)  # (batch, 1, d_model)
        h = h + asset_e
        h = self.pos_encoding(h)
        h = self.encoder(h)             # (batch, seq_len, d_model)
        pooled = h.mean(dim=1)          # (batch, d_model)
        logit = self.head(pooled).squeeze(-1)  # (batch,)
        ens_w = torch.sigmoid(self.ensemble_logit[asset_idx])
        return logit, ens_w


# --------------------------------------------------------------------------
# Training loop
# --------------------------------------------------------------------------

def train_ensemble(dataset: SequenceDataset, asset_names: list, cfg: EnsembleConfig = EnsembleConfig()):
    _require_torch()
    torch.manual_seed(cfg.seed)
    device = cfg.device

    X, y_reg, y_cls, ga = dataset.torch_tensors(device)
    N, seq_len, A, F = X.shape

    n_val = int(N * cfg.val_frac)
    perm = torch.randperm(N)
    train_idx, val_idx = perm[n_val:], perm[:n_val]

    model = AFETransformerEnsemble(n_features=F, n_assets=A, cfg=cfg).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=cfg.lr, weight_decay=cfg.weight_decay)
    bce = nn.BCEWithLogitsLoss()

    history = []

    def run_epoch(idx_tensor, train: bool):
        model.train(train)
        total_loss = 0.0
        n_batches = 0
        idx_list = idx_tensor.tolist()
        for start in range(0, len(idx_list), cfg.batch_size):
            batch_idx = idx_list[start:start + cfg.batch_size]
            if not batch_idx:
                continue
            batch_loss = 0.0
            optimizer.zero_grad()
            # loop assets within the batch (shared-weight model, asset id as feature)
            for a in range(A):
                xb = X[batch_idx, :, a, :]                 # (b, seq_len, F)
                yb = y_cls[batch_idx, a]                     # (b,)
                gab = ga[batch_idx, a]                       # (b,) GA composite (already in [-1,1]-ish)
                asset_idx = torch.full((xb.size(0),), a, dtype=torch.long, device=device)
                logit, ens_w = model(xb, asset_idx)
                ga_prob = torch.sigmoid(gab * 3.0)  # squash GA composite into a pseudo-probability
                blended_logit = torch.log(
                    (ens_w * torch.sigmoid(logit) + (1 - ens_w) * ga_prob).clamp(1e-6, 1 - 1e-6)
                    / (1 - (ens_w * torch.sigmoid(logit) + (1 - ens_w) * ga_prob)).clamp(1e-6, 1 - 1e-6)
                )
                loss = bce(blended_logit, yb)
                batch_loss = batch_loss + loss
            batch_loss = batch_loss / A
            if train:
                batch_loss.backward()
                optimizer.step()
            total_loss += float(batch_loss.detach())
            n_batches += 1
        return total_loss / max(1, n_batches)

    for epoch in range(cfg.epochs):
        train_loss = run_epoch(train_idx, train=True)
        with torch.no_grad():
            val_loss = run_epoch(val_idx, train=False) if len(val_idx) > 0 else float("nan")
        history.append({"epoch": epoch, "train_loss": train_loss, "val_loss": val_loss})
        if epoch % 5 == 0 or epoch == cfg.epochs - 1:
            print(f"[epoch {epoch:3d}] train_loss={train_loss:.4f}  val_loss={val_loss:.4f}")

    return model, history


# --------------------------------------------------------------------------
# Inference / export
# --------------------------------------------------------------------------

def predict_latest(model, dataset: SequenceDataset, asset_names: list, cfg: EnsembleConfig):
    """Run the trained model on the most recent window for every asset and
    return a per-asset final blended score in [0, 1] (probability of positive
    forward return) plus the learned ensemble blend weight."""
    _require_torch()
    model.eval()
    device = cfg.device
    X, _, _, ga = dataset.torch_tensors(device)
    last_t = X.shape[0] - 1
    results = {}
    with torch.no_grad():
        for a, name in enumerate(asset_names):
            xb = X[last_t:last_t + 1, :, a, :]
            asset_idx = torch.tensor([a], dtype=torch.long, device=device)
            logit, ens_w = model(xb, asset_idx)
            transformer_prob = torch.sigmoid(logit).item()
            ga_prob = torch.sigmoid(ga[last_t, a] * 3.0).item()
            w = ens_w.item()
            blended = w * transformer_prob + (1 - w) * ga_prob
            results[name] = {
                "transformer_prob": transformer_prob,
                "ga_prob": ga_prob,
                "ensemble_weight_transformer": w,
                "blended_prob_positive_return": blended,
            }
    return results


def save_model_and_results(model, results: dict, history: list, out_dir: str = "."):
    _require_torch()
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    torch.save(model.state_dict(), out_dir / "afe_transformer_ensemble.pt")
    payload = {
        "meta": {"generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())},
        "training_history": history,
        "latest_predictions": results,
    }
    (out_dir / "deep_ensemble_predictions.json").write_text(json.dumps(payload, indent=2))
    return payload


# --------------------------------------------------------------------------
# CLI / orchestration
# --------------------------------------------------------------------------

def build_ga_composite(ga_weights_json: dict, signals: np.ndarray, asset_names: list, signal_names: list):
    """Reconstruct the (T, A) GA composite score matrix from a saved
    ga_optimized_weights.json payload (see ga_optimizer.save_results)."""
    S, A = len(signal_names), len(asset_names)
    W = np.zeros((S, A))
    for s, sig in enumerate(signal_names):
        for a, asset in enumerate(asset_names):
            W[s, a] = ga_weights_json["weights"][sig][asset]
    scores = signals @ W  # (T, A)
    return np.tanh(scores)  # bounded conviction, consistent with ga_optimizer's position sizing


def main(ga_weights_path: str = "ga_optimized_weights.json", out_dir: str = "."):
    _require_torch()
    import ga_optimizer as gao  # reuse synthetic data + schema for a runnable demo

    ga_path = Path(ga_weights_path)
    if ga_path.exists():
        ga_payload = json.loads(ga_path.read_text())
        signal_names = ga_payload["meta"]["signal_names"]
        asset_names = ga_payload["meta"]["asset_names"]
        # NOTE: for a real run, load the SAME real signals/returns arrays used
        # to produce ga_optimized_weights.json (not synthetic data) here.
        data = gao.make_synthetic_data(signal_names=signal_names, asset_names=asset_names)
    else:
        print(f"{ga_weights_path} not found -- running GA first to produce it.")
        ga_result = gao.main(out_path=ga_weights_path)
        ga_payload = ga_result
        signal_names = ga_payload["meta"]["signal_names"]
        asset_names = ga_payload["meta"]["asset_names"]
        data = gao.make_synthetic_data(signal_names=signal_names, asset_names=asset_names)

    ga_composite = build_ga_composite(ga_payload, data["signals"], asset_names, signal_names)

    cfg = EnsembleConfig()
    dataset = SequenceDataset(data["signals"], ga_composite, data["returns"], seq_len=cfg.seq_len)

    print(f"Training transformer ensemble on {dataset.X.shape[0]} samples, "
          f"{dataset.n_assets} assets, {dataset.n_features} features/asset/timestep...")
    model, history = train_ensemble(dataset, asset_names, cfg)

    results = predict_latest(model, dataset, asset_names, cfg)
    payload = save_model_and_results(model, results, history, out_dir=out_dir)

    print("\nLatest per-asset blended predictions:")
    for name, r in results.items():
        print(f"  {name:>10s}  transformer={r['transformer_prob']:.3f}  "
              f"ga={r['ga_prob']:.3f}  blend_w={r['ensemble_weight_transformer']:.2f}  "
              f"final={r['blended_prob_positive_return']:.3f}")

    return payload


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="Deep learning ensemble for AFE.")
    parser.add_argument("--ga-weights", type=str, default="ga_optimized_weights.json")
    parser.add_argument("--out-dir", type=str, default=".")
    args = parser.parse_args()
    main(ga_weights_path=args.ga_weights, out_dir=args.out_dir)
