def score_synastry_pair(promise_score, timing_score, mean_weight, weights=None):
    if weights is None:
        weights = {"promise_score": 0.40, "timing_score": 0.35, "mean_weight": 0.25}
    score = (
        weights["promise_score"] * promise_score +
        weights["timing_score"] * timing_score +
        weights["mean_weight"] * mean_weight
    )
    if score >= 85:
        label = "Extreme"
    elif score >= 70:
        label = "Very_Strong"
    elif score >= 55:
        label = "Strong"
    elif score >= 40:
        label = "Moderate"
    else:
        label = "Weak"
    return score, label