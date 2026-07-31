"""
ga_optimizer.py
================
Genetic Algorithm optimizer for the AFE (Astrological Financial Engine) v4.0+
combined asset universe.

PURPOSE
-------
Optimizes a weight matrix W[signal, asset] that maps astrological signal
strengths (Saturn-Neptune, Uranus square series, Mars-Uranus, Mercury/Venus
trine Jupiter, plus any additional signals you register) onto a "Unified
Trend Score" per asset in the combined universe (sector ETFs + individual
equities + crypto).

The GA maximizes a fitness function evaluated via walk-forward backtesting
(risk-adjusted return of a long/short signal-weighted book). This module
does NOT assert that the underlying astrological hypotheses have predictive
validity -- it is a generic weight-search / backtesting harness. Swap in
real historical price + signal data (see `load_real_data()`) to get results
that mean something; the built-in synthetic generator exists only so the
optimizer is runnable and testable end-to-end without a live data feed.

DATA CONTRACT
-------------
Two aligned arrays are required for a real run:
  signals: np.ndarray, shape (T, S)  -- daily/period signal strengths in [-1, 1]
  returns: np.ndarray, shape (T, A)  -- forward asset returns aligned to signals[t] -> returns[t]
  asset_names: list[str], length A
  signal_names: list[str], length S

Wire your own loader (Yahoo/finance-query.com pull + your ephemeris/transit
pipeline, e.g. compute_features.py) into `load_real_data()`.

OUTPUT
------
`ga_optimized_weights.json` containing:
  - best weight matrix (signal x asset)
  - per-asset fitness contribution
  - GA run metadata (generations, population, convergence history)

Dependencies: numpy only (no external GA library required).
"""

from __future__ import annotations

import json
import time
import dataclasses
from pathlib import Path
from typing import Callable, Optional

import numpy as np


# --------------------------------------------------------------------------
# Universe definition -- the "combined asset universe"
# --------------------------------------------------------------------------

DEFAULT_ASSETS = [
    "XLK", "XLP", "XLE", "XLC", "XLF", "XLI", "XLV", "XLY", "XLU", "XLB", "XLRE",
    "AMD", "NVDA",
    "BTC-USD", "ETH-USD",
]

DEFAULT_SIGNALS = [
    "saturn_neptune",       # defensive rotation
    "uranus_square_series", # broad volatility
    "mars_uranus",          # energy strength
    "mercury_venus_trine_jupiter",  # communications / comms-adjacent strength
    "bradley_siderograph",  # composite barometer (ported, CC BY-NC-SA 4.0)
]


# --------------------------------------------------------------------------
# Data loading
# --------------------------------------------------------------------------

def load_real_data(signals_path: Optional[str], returns_path: Optional[str]):
    """
    Load real signal/return arrays from disk if paths are provided and exist.
    Expected format: CSV with a date index column, columns = signal/asset names.
    Returns None if paths are not provided/found, signalling the caller to
    fall back to synthetic data.
    """
    if not signals_path or not returns_path:
        return None
    sp, rp = Path(signals_path), Path(returns_path)
    if not (sp.exists() and rp.exists()):
        return None
    try:
        import pandas as pd  # local import; pandas is optional for synthetic-only use
    except ImportError as e:
        raise ImportError(
            "pandas is required to load real CSV data. Install with "
            "`pip install pandas --break-system-packages`."
        ) from e

    sig_df = pd.read_csv(sp, index_col=0, parse_dates=True)
    ret_df = pd.read_csv(rp, index_col=0, parse_dates=True)
    common_idx = sig_df.index.intersection(ret_df.index)
    sig_df = sig_df.loc[common_idx]
    ret_df = ret_df.loc[common_idx]
    return {
        "signals": sig_df.values.astype(np.float64),
        "returns": ret_df.values.astype(np.float64),
        "signal_names": list(sig_df.columns),
        "asset_names": list(ret_df.columns),
        "dates": [str(d) for d in common_idx],
    }


def make_synthetic_data(
    n_periods: int = 1000,
    signal_names=None,
    asset_names=None,
    seed: int = 42,
):
    """
    Synthetic signal/return generator for end-to-end testing of the GA
    when no real data feed is wired up. Embeds a few deliberately weak
    (small effect-size) correlations so the GA has *something* learnable,
    mirroring the modest signal-to-noise ratio expected of any real
    astro-financial hypothesis -- do not mistake this for evidence the
    hypotheses work on real markets.
    """
    rng = np.random.default_rng(seed)
    signal_names = signal_names or DEFAULT_SIGNALS
    asset_names = asset_names or DEFAULT_ASSETS
    S, A = len(signal_names), len(asset_names)

    signals = rng.uniform(-1, 1, size=(n_periods, S))
    noise = rng.normal(0, 0.02, size=(n_periods, A))

    # small ground-truth coupling: signal 0 -> defensive assets (XLP),
    # signal 1 -> broad vol (all techy names), signal 2 -> energy, signal 3 -> comms
    true_beta = np.zeros((S, A))
    name_to_idx = {n: i for i, n in enumerate(asset_names)}
    if "saturn_neptune" in signal_names and "XLP" in asset_names:
        true_beta[signal_names.index("saturn_neptune"), name_to_idx["XLP"]] = 0.01
        if "XLK" in asset_names:
            true_beta[signal_names.index("saturn_neptune"), name_to_idx["XLK"]] = -0.008
    if "uranus_square_series" in signal_names:
        for nm in ("AMD", "NVDA", "XLK"):
            if nm in asset_names:
                true_beta[signal_names.index("uranus_square_series"), name_to_idx[nm]] = -0.012
    if "mars_uranus" in signal_names and "XLE" in asset_names:
        true_beta[signal_names.index("mars_uranus"), name_to_idx["XLE"]] = 0.015
    if "mercury_venus_trine_jupiter" in signal_names and "XLC" in asset_names:
        true_beta[signal_names.index("mercury_venus_trine_jupiter"), name_to_idx["XLC"]] = 0.01

    returns = signals @ true_beta + noise
    return {
        "signals": signals,
        "returns": returns,
        "signal_names": signal_names,
        "asset_names": asset_names,
        "dates": [f"t{i}" for i in range(n_periods)],
    }


# --------------------------------------------------------------------------
# Fitness function
# --------------------------------------------------------------------------

def portfolio_returns_from_weights(weights: np.ndarray, signals: np.ndarray, returns: np.ndarray):
    """
    weights: (S, A) matrix mapping signals -> per-asset conviction
    signals: (T, S)
    returns: (T, A)

    Composite score per asset per period: score[t, a] = signals[t] @ weights[:, a]
    Position size: tanh(score) clipped to [-1, 1] (long/short, position-sized by conviction)
    Period portfolio return: mean across assets of position * forward return (equal capital alloc)
    """
    scores = signals @ weights          # (T, A)
    positions = np.tanh(scores)         # bounded conviction-weighted position
    period_returns = np.mean(positions * returns, axis=1)  # (T,)
    return period_returns


def sharpe_fitness(period_returns: np.ndarray, periods_per_year: int = 252, eps: float = 1e-9):
    mu = np.mean(period_returns)
    sigma = np.std(period_returns) + eps
    return (mu / sigma) * np.sqrt(periods_per_year)


def walk_forward_fitness(weights: np.ndarray, signals: np.ndarray, returns: np.ndarray,
                          n_folds: int = 4, l2_penalty: float = 1e-4):
    """
    Simple walk-forward split: evaluate fitness on out-of-fold windows only,
    to discourage the GA from just overfitting in-sample noise.
    """
    T = signals.shape[0]
    fold_size = T // (n_folds + 1)
    fold_sharpes = []
    for k in range(1, n_folds + 1):
        test_start = k * fold_size
        test_end = min(T, test_start + fold_size)
        if test_end <= test_start:
            continue
        seg_signals = signals[test_start:test_end]
        seg_returns = returns[test_start:test_end]
        pr = portfolio_returns_from_weights(weights, seg_signals, seg_returns)
        fold_sharpes.append(sharpe_fitness(pr))
    if not fold_sharpes:
        return -np.inf
    mean_oos_sharpe = float(np.mean(fold_sharpes))
    penalty = l2_penalty * float(np.sum(weights ** 2))
    return mean_oos_sharpe - penalty


# --------------------------------------------------------------------------
# Genetic Algorithm
# --------------------------------------------------------------------------

@dataclasses.dataclass
class GAConfig:
    population_size: int = 120
    generations: int = 80
    elite_frac: float = 0.10
    tournament_size: int = 4
    crossover_rate: float = 0.75
    mutation_rate: float = 0.15
    mutation_sigma: float = 0.25
    weight_bound: float = 3.0
    n_folds: int = 4
    l2_penalty: float = 1e-4
    seed: int = 7
    patience: int = 15  # early stop if no improvement for this many generations


class GeneticOptimizer:
    def __init__(self, signals: np.ndarray, returns: np.ndarray,
                 signal_names: list, asset_names: list, config: GAConfig = GAConfig()):
        self.signals = signals
        self.returns = returns
        self.signal_names = signal_names
        self.asset_names = asset_names
        self.cfg = config
        self.S = len(signal_names)
        self.A = len(asset_names)
        self.rng = np.random.default_rng(config.seed)
        self.history = []

    def _init_population(self) -> np.ndarray:
        cfg = self.cfg
        pop = self.rng.normal(0, 0.5, size=(cfg.population_size, self.S, self.A))
        return np.clip(pop, -cfg.weight_bound, cfg.weight_bound)

    def _fitness(self, weights: np.ndarray) -> float:
        return walk_forward_fitness(
            weights, self.signals, self.returns,
            n_folds=self.cfg.n_folds, l2_penalty=self.cfg.l2_penalty,
        )

    def _tournament_select(self, pop: np.ndarray, fitnesses: np.ndarray) -> np.ndarray:
        cfg = self.cfg
        idxs = self.rng.integers(0, len(pop), size=cfg.tournament_size)
        best_idx = idxs[np.argmax(fitnesses[idxs])]
        return pop[best_idx].copy()

    def _crossover(self, parent_a: np.ndarray, parent_b: np.ndarray) -> tuple:
        cfg = self.cfg
        if self.rng.random() > cfg.crossover_rate:
            return parent_a.copy(), parent_b.copy()
        mask = self.rng.random(parent_a.shape) < 0.5
        child_a = np.where(mask, parent_a, parent_b)
        child_b = np.where(mask, parent_b, parent_a)
        return child_a, child_b

    def _mutate(self, individual: np.ndarray) -> np.ndarray:
        cfg = self.cfg
        mask = self.rng.random(individual.shape) < cfg.mutation_rate
        noise = self.rng.normal(0, cfg.mutation_sigma, size=individual.shape)
        mutated = individual + mask * noise
        return np.clip(mutated, -cfg.weight_bound, cfg.weight_bound)

    def run(self, verbose: bool = True) -> dict:
        cfg = self.cfg
        pop = self._init_population()
        n_elite = max(1, int(cfg.population_size * cfg.elite_frac))

        best_weights = None
        best_fitness = -np.inf
        no_improve_gens = 0

        for gen in range(cfg.generations):
            fitnesses = np.array([self._fitness(ind) for ind in pop])
            gen_best_idx = int(np.argmax(fitnesses))
            gen_best_fitness = float(fitnesses[gen_best_idx])

            if gen_best_fitness > best_fitness:
                best_fitness = gen_best_fitness
                best_weights = pop[gen_best_idx].copy()
                no_improve_gens = 0
            else:
                no_improve_gens += 1

            self.history.append({
                "generation": gen,
                "best_fitness": gen_best_fitness,
                "mean_fitness": float(np.mean(fitnesses)),
                "running_best": best_fitness,
            })
            if verbose and (gen % 5 == 0 or gen == cfg.generations - 1):
                print(f"[gen {gen:3d}] best={gen_best_fitness:+.4f} "
                      f"mean={np.mean(fitnesses):+.4f} running_best={best_fitness:+.4f}")

            if no_improve_gens >= cfg.patience:
                if verbose:
                    print(f"Early stopping at generation {gen} (no improvement in {cfg.patience} gens).")
                break

            elite_idx = np.argsort(fitnesses)[-n_elite:]
            new_pop = [pop[i].copy() for i in elite_idx]

            while len(new_pop) < cfg.population_size:
                pa = self._tournament_select(pop, fitnesses)
                pb = self._tournament_select(pop, fitnesses)
                ca, cb = self._crossover(pa, pb)
                new_pop.append(self._mutate(ca))
                if len(new_pop) < cfg.population_size:
                    new_pop.append(self._mutate(cb))

            pop = np.array(new_pop[:cfg.population_size])

        return {
            "best_weights": best_weights,
            "best_fitness": best_fitness,
            "history": self.history,
        }


# --------------------------------------------------------------------------
# Reporting
# --------------------------------------------------------------------------

def per_asset_contribution(weights: np.ndarray, signals: np.ndarray, returns: np.ndarray,
                            asset_names: list) -> dict:
    scores = signals @ weights
    positions = np.tanh(scores)
    contributions = {}
    for a, name in enumerate(asset_names):
        pr = positions[:, a] * returns[:, a]
        contributions[name] = {
            "mean_period_return": float(np.mean(pr)),
            "sharpe": float(sharpe_fitness(pr)),
            "hit_rate": float(np.mean(np.sign(pr) == np.sign(returns[:, a]))),
        }
    return contributions


def save_results(result: dict, signal_names: list, asset_names: list, out_path: str):
    weights = result["best_weights"]
    payload = {
        "meta": {
            "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "generations_run": len(result["history"]),
            "best_fitness_oos_sharpe": result["best_fitness"],
            "signal_names": signal_names,
            "asset_names": asset_names,
        },
        "weights": {
            sig: {asset: float(weights[s, a]) for a, asset in enumerate(asset_names)}
            for s, sig in enumerate(signal_names)
        },
        "convergence_history": result["history"],
    }
    Path(out_path).write_text(json.dumps(payload, indent=2))
    return payload


# --------------------------------------------------------------------------
# CLI entry point
# --------------------------------------------------------------------------

def main(signals_path: Optional[str] = None, returns_path: Optional[str] = None,
          out_path: str = "ga_optimized_weights.json", config: GAConfig = GAConfig()):
    data = load_real_data(signals_path, returns_path)
    if data is None:
        print("No real data paths given/found -- using synthetic data for a full "
              "end-to-end smoke test. Wire load_real_data() to your actual feed "
              "(finance-query.com pull + compute_features.py output) for real results.")
        data = make_synthetic_data()

    optimizer = GeneticOptimizer(
        signals=data["signals"], returns=data["returns"],
        signal_names=data["signal_names"], asset_names=data["asset_names"],
        config=config,
    )
    result = optimizer.run(verbose=True)
    payload = save_results(result, data["signal_names"], data["asset_names"], out_path)

    contributions = per_asset_contribution(
        result["best_weights"], data["signals"], data["returns"], data["asset_names"]
    )
    print("\nPer-asset contribution (in-sample, full period):")
    for asset, stats in contributions.items():
        print(f"  {asset:>10s}  sharpe={stats['sharpe']:+.3f}  "
              f"hit_rate={stats['hit_rate']:.3f}  mean_ret={stats['mean_period_return']:+.5f}")

    return payload


if __name__ == "__main__":
    import argparse
    parser = argparse.ArgumentParser(description="GA optimizer for AFE combined asset universe.")
    parser.add_argument("--signals", type=str, default=None, help="CSV path to real signal data")
    parser.add_argument("--returns", type=str, default=None, help="CSV path to real return data")
    parser.add_argument("--out", type=str, default="ga_optimized_weights.json")
    parser.add_argument("--generations", type=int, default=80)
    parser.add_argument("--population", type=int, default=120)
    args = parser.parse_args()

    cfg = GAConfig(generations=args.generations, population_size=args.population)
    main(signals_path=args.signals, returns_path=args.returns, out_path=args.out, config=cfg)
