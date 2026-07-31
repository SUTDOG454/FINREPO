from math import log1p

ASPECT_WEIGHTS = {
    "conjunction": 1.30,
    "opposition": 1.18,
    "trine": 1.12,
    "sextile": 1.08,
    "square": 1.00,
}

NODE_ASPECT_WEIGHTS = {
    "conjunction": 1.12,
    "opposition": 1.08,
    "trine": 1.05,
    "sextile": 1.03,
    "square": 1.00,
}

MIDPOINT_ASPECT_WEIGHTS = {
    "conjunction": 1.40,
    "opposition": 1.22,
    "trine": 1.10,
    "sextile": 1.06,
    "square": 0.98,
}

DEFAULTS = {
    "sun_moon_midpoint": {"base_weight": 1.40, "best_orb": 1.0, "strong_orb": 1.5, "preferred_orb": 2.0, "secondary_orb": 2.5},
    "moon_vertex": {"base_weight": 1.18, "best_orb": 1.0, "strong_orb": 1.5, "preferred_orb": 2.0, "secondary_orb": 2.5},
    "north_node_vertex": {"base_weight": 1.05, "best_orb": 1.0, "strong_orb": 1.5, "preferred_orb": 2.5, "secondary_orb": 3.5},
}

HOUSE_OVERLAY_WEIGHTS = {
    1: 1.12, 2: 1.04, 3: 1.02, 4: 1.06, 5: 1.10, 6: 0.98,
    7: 1.15, 8: 1.08, 9: 1.05, 10: 1.03, 11: 1.07, 12: 0.94,
}

LABELS = [
    (0, "No_Influence"),
    (20, "Weak"),
    (35, "Moderate"),
    (50, "Strong"),
    (70, "Very_Strong"),
    (85, "Extreme"),
]


def chi_score(chi_square: float, occurrences: int, min_chi: float = 2.0, min_occurrences: int = 20) -> float:
    if chi_square < min_chi or occurrences < min_occurrences:
        return 0.0
    return log1p(chi_square) * 10.0


def orb_factor(orb: float | None, best: float, strong: float, preferred: float, secondary: float) -> float:
    if orb is None:
        return 1.0
    if orb <= best:
        return 1.0
    if orb <= strong:
        return 0.92
    if orb <= preferred:
        return 0.84
    if orb <= secondary:
        return 0.74
    return 0.60


def aspect_factor(aspect: str, node_type: str = "planetary") -> float:
    if node_type == "midpoint":
        return MIDPOINT_ASPECT_WEIGHTS.get(aspect, 1.0)
    if node_type == "vertex_node":
        return NODE_ASPECT_WEIGHTS.get(aspect, 1.0)
    return ASPECT_WEIGHTS.get(aspect, 1.0)


def support_multiplier(flags: dict | None = None) -> float:
    flags = flags or {}
    m = 1.0
    if flags.get("classical_synastry"): m *= 1.10
    if flags.get("venus"): m *= 1.12
    if flags.get("saturn"): m *= 1.08
    if flags.get("juno"): m *= 1.10
    if flags.get("sun_moon_midpoint"): m *= 1.15
    if flags.get("harmonic9"): m *= 1.08
    if flags.get("uranian"): m *= 1.10
    return m


def house_overlay_multiplier(houses: list[int] | None = None) -> float:
    if not houses:
        return 1.0
    m = 1.0
    for h in houses:
        m *= HOUSE_OVERLAY_WEIGHTS.get(int(h), 1.0)
    return m


def node_score(node_name: str, chi_square: float, occurrences: int, aspect: str, orb: float | None, support: dict | None = None, houses: list[int] | None = None, replication_factor: float = 1.0) -> float:
    if node_name not in DEFAULTS:
        raise ValueError(f"Unknown node: {node_name}")
    d = DEFAULTS[node_name]
    base = chi_score(chi_square, occurrences)
    if base == 0:
        return 0.0
    return base * d["base_weight"] * aspect_factor(aspect, "midpoint" if node_name == "sun_moon_midpoint" else "vertex_node") * orb_factor(orb, d["best_orb"], d["strong_orb"], d["preferred_orb"], d["secondary_orb"]) * support_multiplier(support) * house_overlay_multiplier(houses) * replication_factor


def classify(score: float) -> str:
    label = "No_Influence"
    for cutoff, name in LABELS:
        if score >= cutoff:
            label = name
    return label


def final_marriage_score(signatures: list[dict], replication_factor: float = 1.0) -> dict:
    details = []
    total = 0.0
    for s in signatures:
        score = node_score(replication_factor=replication_factor, **s)
        total += score
        details.append({**s, "score": round(score, 4)})
    return {"final_score": round(total, 4), "classification": classify(total), "details": details}
