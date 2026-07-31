from math import log1p

DEFAULTS = {
    'relationship_marriage_tree': {'base_weight': 1.25, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5},
    'leadership_tree_ZE_KR': {'base_weight': 1.05, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5},
    'intellect_tree_ME_AP': {'base_weight': 1.00, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5},
    'creative_obstacle_tree_MA_AD': {'base_weight': 0.98, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5},
    'wealth_tree_JU_PL': {'base_weight': 1.10, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5},
}

ASPECT_WEIGHTS = {'conjunction': 1.30, 'opposition': 1.18, 'trine': 1.12, 'sextile': 1.08, 'square': 1.00}
TREE_ROLE_WEIGHTS = {'relationship_marriage_tree': 1.25, 'leadership_tree_ZE_KR': 1.05, 'intellect_tree_ME_AP': 1.00, 'creative_obstacle_tree_MA_AD': 0.98, 'wealth_tree_JU_PL': 1.10}

HARMONIC_WEIGHTS = {'harmonic5':1.05,'harmonic7':1.08,'harmonic9':1.12,'harmonic11':1.04,'harmonic13':1.03,'harmonic24':1.02,'harmonic32':1.01}

LABELS = [(0,'No_Influence'),(20,'Weak'),(35,'Moderate'),(50,'Strong'),(70,'Very_Strong'),(85,'Extreme')]

def chi_score(chi_square, occurrences, min_chi=2.0, min_occurrences=20):
    if chi_square < min_chi or occurrences < min_occurrences:
        return 0.0
    return log1p(chi_square) * 10.0

def orb_factor(orb, best, strong, preferred, secondary):
    if orb is None: return 1.0
    if orb <= best: return 1.0
    if orb <= strong: return 0.92
    if orb <= preferred: return 0.84
    if orb <= secondary: return 0.74
    return 0.60

def aspect_factor(aspect):
    return ASPECT_WEIGHTS.get(aspect, 1.0)

def harmonic_multiplier(flags=None):
    flags = flags or {}
    m = 1.0
    for k,v in HARMONIC_WEIGHTS.items():
        if flags.get(k): m *= v
    return m

def classify(score):
    label = 'No_Influence'
    for cutoff,name in LABELS:
        if score >= cutoff:
            label = name
    return label

def tree_score(tree_name, chi_square, occurrences, aspect='conjunction', orb=None, harmonic_flags=None, support_multiplier=1.0, replication_factor=1.0):
    d = DEFAULTS[tree_name]
    base = chi_score(chi_square, occurrences)
    if base == 0: return 0.0
    return base * d['base_weight'] * TREE_ROLE_WEIGHTS.get(tree_name,1.0) * aspect_factor(aspect) * orb_factor(orb, d['best_orb'], d['strong_orb'], d['preferred_orb'], d['secondary_orb']) * harmonic_multiplier(harmonic_flags) * support_multiplier * replication_factor

def final_marriage_score(signatures, replication_factor=1.0):
    details=[]
    total=0.0
    for s in signatures:
        score = tree_score(replication_factor=replication_factor, **s)
        total += score
        details.append({**s, 'score': round(score, 4)})
    return {'final_score': round(total, 4), 'classification': classify(total), 'details': details}
