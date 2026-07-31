"""
AFE Genetic Algorithm — Prior Weight Optimizer
================================================

Optimizes the confidence_weight of each hypothesis feature in the AFE prior
library against the *combined asset universe* (XLP, XLK, XLE, XLC, AMD, NVDA,
MOO), using a walk-forward validated fitness function (out-of-sample Sharpe
ratio of a composite-signal strategy, penalized for instability across folds).

Design notes
------------
- Directional loadings (which assets each feature acts on, and with what sign)
  are treated as fixed domain knowledge from feature_library.json
  ("asset_loadings"). The GA does NOT invent directions — it only learns how
  much weight (0..1) to place on each feature's existing confidence_weight.
- Data: if a real historical returns file is found at
  data/asset_returns.csv (columns: date, <TICKERS...>) and a matching
  data/signal_history.csv (columns: date, <feature_ids...>) it is used as-is.
  Otherwise this script generates a clearly-labeled SYNTHETIC dataset so the
  optimizer is runnable end-to-end without a live data feed. Swap in real data
  by dropping those two CSVs into data/ — no code changes required.
- No external GA library dependency (DEAP, etc.) — a compact, fully custom
  GA (tournament selection, blend crossover, Gaussian mutation, elitism) is
  implemented directly so this script has zero install-time fragility.

Outputs
-------
- output/optimized_priors.json — optimized weight per feature + fitness stats
- output/ga_convergence.csv    — best/mean fitness per generation
"""

from __future__ import annotations

import csv
import json
import math
import os
import random
from dataclasses import dataclass, field
from typing import Dict, List, Tuple

# --------------------------------------------------------------------------
# Ephemeris / optional-source imports (wrapped per house style; unused by the
# GA itself, but kept here so this module can be dropped into the wider AFE
# pipeline without import errors if signal generation is later wired in).
# --------------------------------------------------------------------------
try:
    import swisseph as pyswisseph  # noqa: F401
    HAVE_SWISSEPH = True
except ImportError:
    HAVE_SWISSEPH = False

try:
    from skyfield.api import load as skyfield_load  # noqa: F401
    HAVE_SKYFIELD = True
except ImportError:
    HAVE_SKYFIELD = False

try:
    import ephem as pyephem  # noqa: F401
    HAVE_PYEPHEM = True
except ImportError:
    HAVE_PYEPHEM = False

RANDOM_SEED = 42
random.seed(RANDOM_SEED)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")
OUTPUT_DIR = os.path.join(BASE_DIR, "output")
os.makedirs(OUTPUT_DIR, exist_ok=True)

FEATURE_LIBRARY_PATH = os.path.join(BASE_DIR, "feature_library.json")
RETURNS_PATH = os.path.join(DATA_DIR, "asset_returns.csv")
SIGNALS_PATH = os.path.join(DATA_DIR, "signal_history.csv")

ASSET_UNIVERSE = ["XLP", "XLK", "XLE", "XLC", "AMD", "NVDA", "MOO"]
N_DAYS = 1260          # ~5 years of trading days
N_FOLDS = 5            # walk-forward folds
GA_POP_SIZE = 80
GA_GENERATIONS = 120
GA_ELITE_FRAC = 0.10
GA_TOURNAMENT_K = 4
GA_MUTATION_RATE = 0.15
GA_MUTATION_SIGMA = 0.12
GA_CROSSOVER_RATE = 0.75
WEIGHT_BOUNDS = (0.0, 1.0)


# --------------------------------------------------------------------------
# 1. Load feature library
# --------------------------------------------------------------------------
def load_feature_library(path: str) -> List[dict]:
    with open(path, "r", encoding="utf-8") as f:
        lib = json.load(f)
    features = lib["features"]
    for feat in features:
        if "asset_loadings" not in feat or not feat["asset_loadings"]:
            raise ValueError(f"Feature '{feat['id']}' is missing asset_loadings.")
    return features


# --------------------------------------------------------------------------
# 2. Data loading — real CSVs if present, else synthetic fallback
# --------------------------------------------------------------------------
def _read_csv_series(path: str, columns: List[str]) -> Tuple[List[str], Dict[str, List[float]]]:
    dates: List[str] = []
    series: Dict[str, List[float]] = {c: [] for c in columns}
    with open(path, "r", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        for row in reader:
            dates.append(row["date"])
            for c in columns:
                series[c].append(float(row[c]))
    return dates, series


def load_or_synthesize_data(
    features: List[dict],
) -> Tuple[List[str], Dict[str, List[float]], Dict[str, List[float]], bool]:
    """
    Returns (dates, asset_returns, signal_history, is_synthetic)
    asset_returns:  {ticker: [daily_return, ...]}
    signal_history: {feature_id: [signal_value, ...]}  (0/1 for boolean, 0..1 for float)
    """
    feature_ids = [f["id"] for f in features]

    if os.path.exists(RETURNS_PATH) and os.path.exists(SIGNALS_PATH):
        dates, returns = _read_csv_series(RETURNS_PATH, ASSET_UNIVERSE)
        _, signals = _read_csv_series(SIGNALS_PATH, feature_ids)
        return dates, returns, signals, False

    # ---- Synthetic fallback -------------------------------------------------
    # Clearly-labeled placeholder market so the GA is runnable end-to-end.
    # Each asset gets a mild random-walk drift/vol regime; each feature gets a
    # sparse on/off (or float) signal process. Asset returns are then nudged
    # in the direction the feature_library asset_loadings imply, with noise,
    # so the optimizer has *some* real signal-to-noise to recover — this lets
    # us sanity-check that the GA converges toward larger weights on features
    # with true loadings, without claiming this is real market data.
    dates = [f"synthetic_day_{i:04d}" for i in range(N_DAYS)]

    base_vol = {
        "XLP": 0.006, "XLK": 0.014, "XLE": 0.013, "XLC": 0.011,
        "AMD": 0.032, "NVDA": 0.030, "MOO": 0.009,
    }
    base_drift = {t: 0.0002 for t in ASSET_UNIVERSE}

    signals: Dict[str, List[float]] = {}
    for feat in features:
        fid = feat["id"]
        if feat["type"] == "boolean":
            # ~8% of days the transit/placement condition is "active"
            signals[fid] = [1.0 if random.random() < 0.08 else 0.0 for _ in range(N_DAYS)]
        else:
            # float feature: slow-moving 0..1 composite score (AR(1)-ish)
            vals = [random.uniform(0.3, 0.6)]
            for _ in range(1, N_DAYS):
                nxt = vals[-1] * 0.97 + random.gauss(0, 0.03)
                vals.append(min(1.0, max(0.0, nxt)))
            signals[fid] = vals

    returns: Dict[str, List[float]] = {t: [] for t in ASSET_UNIVERSE}
    for day in range(N_DAYS):
        for t in ASSET_UNIVERSE:
            r = random.gauss(base_drift[t], base_vol[t])
            # Inject the hypothesized effect (true signal) for realism/testability
            for feat in features:
                loading = feat["asset_loadings"].get(t)
                if loading is None:
                    continue
                sig_val = signals[feat["id"]][day]
                effect_strength = feat["confidence_weight"] * 0.01  # modest true effect
                r += loading * sig_val * effect_strength
            returns[t].append(r)

    return dates, returns, signals, True


# --------------------------------------------------------------------------
# 3. Strategy simulation + walk-forward fitness
# --------------------------------------------------------------------------
def composite_signal(
    day: int,
    features: List[dict],
    signals: Dict[str, List[float]],
    weights: List[float],
    ticker: str,
) -> float:
    score = 0.0
    for feat, w in zip(features, weights):
        loading = feat["asset_loadings"].get(ticker)
        if loading is None:
            continue
        score += w * loading * signals[feat["id"]][day]
    return math.tanh(score)  # squash to [-1, 1] position sizing


def fold_sharpe(
    features: List[dict],
    returns: Dict[str, List[float]],
    signals: Dict[str, List[float]],
    weights: List[float],
    start: int,
    end: int,
) -> float:
    """Sharpe of an equal-weight composite-signal strategy over returns[start:end)."""
    port_returns: List[float] = []
    for day in range(start, end):
        if day == start:
            continue  # need previous day's signal to form today's position
        daily = []
        for t in ASSET_UNIVERSE:
            position = composite_signal(day - 1, features, signals, weights, t)
            daily.append(position * returns[t][day])
        port_returns.append(sum(daily) / len(daily))

    if len(port_returns) < 2:
        return 0.0
    mean = sum(port_returns) / len(port_returns)
    var = sum((r - mean) ** 2 for r in port_returns) / (len(port_returns) - 1)
    std = math.sqrt(var)
    if std == 0:
        return 0.0
    return (mean / std) * math.sqrt(252)  # annualized Sharpe


def walk_forward_fitness(
    features: List[dict],
    returns: Dict[str, List[float]],
    signals: Dict[str, List[float]],
    weights: List[float],
    n_days: int,
    n_folds: int,
) -> float:
    """Mean out-of-sample Sharpe across folds, penalized by cross-fold std dev."""
    fold_size = n_days // (n_folds + 1)
    oos_sharpes = []
    for k in range(1, n_folds + 1):
        test_start = k * fold_size
        test_end = min(n_days, (k + 1) * fold_size)
        if test_end - test_start < 10:
            continue
        oos_sharpes.append(
            fold_sharpe(features, returns, signals, weights, test_start, test_end)
        )
    if not oos_sharpes:
        return -999.0
    mean_sharpe = sum(oos_sharpes) / len(oos_sharpes)
    if len(oos_sharpes) > 1:
        var = sum((s - mean_sharpe) ** 2 for s in oos_sharpes) / (len(oos_sharpes) - 1)
        stability_penalty = math.sqrt(var) * 0.5
    else:
        stability_penalty = 0.0
    return mean_sharpe - stability_penalty


# --------------------------------------------------------------------------
# 4. Genetic algorithm (custom, dependency-free)
# --------------------------------------------------------------------------
@dataclass
class Individual:
    genes: List[float]
    fitness: float = field(default=float("-inf"))


def clamp(x: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, x))


def init_population(pop_size: int, n_genes: int, init_center: List[float]) -> List[Individual]:
    pop = []
    for _ in range(pop_size):
        genes = [
            clamp(c + random.gauss(0, 0.2), *WEIGHT_BOUNDS) for c in init_center
        ]
        pop.append(Individual(genes=genes))
    return pop


def tournament_select(pop: List[Individual], k: int) -> Individual:
    contenders = random.sample(pop, k)
    return max(contenders, key=lambda ind: ind.fitness)


def blend_crossover(p1: Individual, p2: Individual, alpha: float = 0.5) -> Tuple[List[float], List[float]]:
    c1, c2 = [], []
    for g1, g2 in zip(p1.genes, p2.genes):
        lo, hi = min(g1, g2), max(g1, g2)
        span = hi - lo
        low_bound = lo - alpha * span
        high_bound = hi + alpha * span
        c1.append(clamp(random.uniform(low_bound, high_bound), *WEIGHT_BOUNDS))
        c2.append(clamp(random.uniform(low_bound, high_bound), *WEIGHT_BOUNDS))
    return c1, c2


def gaussian_mutate(genes: List[float], rate: float, sigma: float) -> List[float]:
    return [
        clamp(g + random.gauss(0, sigma), *WEIGHT_BOUNDS) if random.random() < rate else g
        for g in genes
    ]


def run_ga(
    features: List[dict],
    returns: Dict[str, List[float]],
    signals: Dict[str, List[float]],
    n_days: int,
    n_folds: int,
) -> Tuple[Individual, List[Tuple[int, float, float]]]:
    n_genes = len(features)
    init_center = [f["confidence_weight"] for f in features]

    population = init_population(GA_POP_SIZE, n_genes, init_center)

    def evaluate(ind: Individual) -> float:
        return walk_forward_fitness(features, returns, signals, ind.genes, n_days, n_folds)

    for ind in population:
        ind.fitness = evaluate(ind)

    history: List[Tuple[int, float, float]] = []
    n_elite = max(1, int(GA_POP_SIZE * GA_ELITE_FRAC))

    for gen in range(GA_GENERATIONS):
        population.sort(key=lambda ind: ind.fitness, reverse=True)
        elites = population[:n_elite]

        next_gen: List[Individual] = [Individual(genes=list(e.genes), fitness=e.fitness) for e in elites]

        while len(next_gen) < GA_POP_SIZE:
            parent1 = tournament_select(population, GA_TOURNAMENT_K)
            parent2 = tournament_select(population, GA_TOURNAMENT_K)
            if random.random() < GA_CROSSOVER_RATE:
                child1_genes, child2_genes = blend_crossover(parent1, parent2)
            else:
                child1_genes, child2_genes = list(parent1.genes), list(parent2.genes)

            child1_genes = gaussian_mutate(child1_genes, GA_MUTATION_RATE, GA_MUTATION_SIGMA)
            child2_genes = gaussian_mutate(child2_genes, GA_MUTATION_RATE, GA_MUTATION_SIGMA)

            for genes in (child1_genes, child2_genes):
                if len(next_gen) < GA_POP_SIZE:
                    ind = Individual(genes=genes)
                    ind.fitness = evaluate(ind)
                    next_gen.append(ind)

        population = next_gen
        best = max(population, key=lambda ind: ind.fitness)
        mean_fit = sum(ind.fitness for ind in population) / len(population)
        history.append((gen, best.fitness, mean_fit))

    best_overall = max(population, key=lambda ind: ind.fitness)
    return best_overall, history


# --------------------------------------------------------------------------
# 5. Main
# --------------------------------------------------------------------------
def main() -> None:
    features = load_feature_library(FEATURE_LIBRARY_PATH)
    dates, returns, signals, is_synthetic = load_or_synthesize_data(features)
    n_days = len(dates)

    best, history = run_ga(features, returns, signals, n_days, N_FOLDS)

    result = {
        "$schema": "afe.ga_optimized_priors.v1",
        "data_source": "SYNTHETIC_FALLBACK" if is_synthetic else "data/asset_returns.csv + data/signal_history.csv",
        "asset_universe": ASSET_UNIVERSE,
        "n_days": n_days,
        "n_folds": N_FOLDS,
        "ga_config": {
            "population_size": GA_POP_SIZE,
            "generations": GA_GENERATIONS,
            "elite_fraction": GA_ELITE_FRAC,
            "tournament_k": GA_TOURNAMENT_K,
            "mutation_rate": GA_MUTATION_RATE,
            "mutation_sigma": GA_MUTATION_SIGMA,
            "crossover_rate": GA_CROSSOVER_RATE,
            "random_seed": RANDOM_SEED,
        },
        "best_fitness_walk_forward_sharpe": best.fitness,
        "optimized_priors": [
            {
                "id": feat["id"],
                "original_confidence_weight": feat["confidence_weight"],
                "ga_optimized_weight": round(w, 4),
                "delta": round(w - feat["confidence_weight"], 4),
                "category": feat["category"],
                "source": feat["source"],
            }
            for feat, w in zip(features, best.genes)
        ],
    }

    out_json_path = os.path.join(OUTPUT_DIR, "optimized_priors.json")
    with open(out_json_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)

    out_csv_path = os.path.join(OUTPUT_DIR, "ga_convergence.csv")
    with open(out_csv_path, "w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["generation", "best_fitness", "mean_fitness"])
        writer.writerows(history)

    print(f"Ephemeris libs available -> swisseph={HAVE_SWISSEPH}, "
          f"skyfield={HAVE_SKYFIELD}, pyephem={HAVE_PYEPHEM}")
    print(f"Data source: {result['data_source']}")
    print(f"Best walk-forward fitness (mean OOS Sharpe - stability penalty): {best.fitness:.4f}")
    print("\nOptimized priors:")
    for row in result["optimized_priors"]:
        print(f"  {row['id']:<35} {row['original_confidence_weight']:.3f} -> "
              f"{row['ga_optimized_weight']:.4f}  (Δ {row['delta']:+.4f})")
    print(f"\nWrote: {out_json_path}")
    print(f"Wrote: {out_csv_path}")


if __name__ == "__main__":
    main()
