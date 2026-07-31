from __future__ import annotations
from typing import List, Optional, Literal, Dict, Any
from pydantic import BaseModel, Field, confloat
from math import log1p

ZodiacType = Literal['tropical', 'sidereal']
HouseSystem = Literal['Placidus', 'Equal', 'WholeSign', 'Koch', 'Regiomontanus', 'Campanus', 'Topocentric']
ReferenceFrame = Literal['natal', 'synastry', 'composite', 'davison', 'harmonic', 'magi', 'uranian']

class OrbRules(BaseModel):
    best_orb_max: confloat(ge=0)
    strong_orb_max: confloat(ge=0)
    preferred_orb_max: confloat(ge=0)
    secondary_orb_max: confloat(ge=0)

class ChartContext(BaseModel):
    zodiac_type: ZodiacType
    house_system: HouseSystem
    reference_frame: ReferenceFrame
    ayanamsa: Optional[str] = None
    orb_standard: Optional[str] = None

class RelationshipNode(BaseModel):
    core_archetype: Literal['Social Synthesis and Partnership']
    primary_axis: Literal['VE/CU']
    formula_logic: Literal['VE + CU - AR = Focal Point']
    primary_node: Dict[str, Any]
    modifier_nodes: List[Dict[str, Any]]
    interpretation_nodes: Dict[str, str]
    scoring_behavior: Optional[Dict[str, float]] = None

class MasterSchema(BaseModel):
    engine_id: str
    engine_name: str
    engine_version: str
    chart_context: ChartContext
    relationship_marriage_tree: Optional[RelationshipNode] = None

ASPECT_WEIGHTS = {'conjunction': 1.30, 'opposition': 1.18, 'trine': 1.12, 'sextile': 1.08, 'square': 1.00}
TREE_ROLE_WEIGHTS = {'relationship_marriage_tree': 1.25, 'leadership_tree_ZE_KR': 1.05, 'intellect_tree_ME_AP': 1.00, 'creative_obstacle_tree_MA_AD': 0.98, 'wealth_tree_JU_PL': 1.10}
HARMONIC_WEIGHTS = {'5th':1.05,'7th':1.08,'9th':1.12,'11th':0.98,'13th':0.96,'24th':0.94,'32th':0.92}
TREE_HARMONIC_AFFINITY = {'relationship_marriage_tree':['5th','7th','9th'], 'leadership_tree_ZE_KR':['7th','11th'], 'intellect_tree_ME_AP':['5th','7th','11th'], 'creative_obstacle_tree_MA_AD':['11th','13th','24th'], 'wealth_tree_JU_PL':['5th','9th','24th']}
DEFAULTS = {'relationship_marriage_tree': {'base_weight': 1.25, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5}, 'leadership_tree_ZE_KR': {'base_weight': 1.05, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5}, 'intellect_tree_ME_AP': {'base_weight': 1.00, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5}, 'creative_obstacle_tree_MA_AD': {'base_weight': 0.98, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5}, 'wealth_tree_JU_PL': {'base_weight': 1.10, 'best_orb': 1.0, 'strong_orb': 1.5, 'preferred_orb': 2.0, 'secondary_orb': 2.5}}
LABELS = [(0,'No_Influence'),(20,'Weak'),(35,'Moderate'),(50,'Strong'),(70,'Very_Strong'),(85,'Extreme')]

def calculate_harmonic_longitude(longitude: float, harmonic_number: int) -> float:
    return (longitude * harmonic_number) % 360.0

def chi_score(chi_square: float, occurrences: int, min_chi: float = 2.0, min_occurrences: int = 20) -> float:
    return 0.0 if chi_square < min_chi or occurrences < min_occurrences else log1p(chi_square) * 10.0

def orb_factor(orb: Optional[float], best: float, strong: float, preferred: float, secondary: float) -> float:
    if orb is None: return 1.0
    if orb <= best: return 1.0
    if orb <= strong: return 0.92
    if orb <= preferred: return 0.84
    if orb <= secondary: return 0.74
    return 0.60

def aspect_factor(aspect: str) -> float:
    return ASPECT_WEIGHTS.get(aspect, 1.0)

def harmonic_multiplier(tree_name: str, harmonic_flags: Optional[Dict[str, bool]] = None) -> float:
    harmonic_flags = harmonic_flags or {}
    m = 1.0
    for h in TREE_HARMONIC_AFFINITY.get(tree_name, []):
        if harmonic_flags.get(h):
            m *= HARMONIC_WEIGHTS[h]
    return m

def classify(score: float) -> str:
    label = 'No_Influence'
    for cutoff, name in LABELS:
        if score >= cutoff:
            label = name
    return label

def tree_score(tree_name: str, chi_square: float, occurrences: int, aspect: str = 'conjunction', orb: Optional[float] = None, harmonic_flags: Optional[Dict[str, bool]] = None, support_multiplier: float = 1.0, replication_factor: float = 1.0) -> float:
    d = DEFAULTS[tree_name]
    base = chi_score(chi_square, occurrences)
    if base == 0: return 0.0
    return base * d['base_weight'] * TREE_ROLE_WEIGHTS.get(tree_name, 1.0) * aspect_factor(aspect) * orb_factor(orb, d['best_orb'], d['strong_orb'], d['preferred_orb'], d['secondary_orb']) * harmonic_multiplier(tree_name, harmonic_flags) * support_multiplier * replication_factor

def final_marriage_score(signatures: List[Dict[str, Any]], replication_factor: float = 1.0) -> Dict[str, Any]:
    details = []
    total = 0.0
    for s in signatures:
        score = tree_score(replication_factor=replication_factor, **s)
        total += score
        details.append({**s, 'score': round(score, 4)})
    return {'final_score': round(total, 4), 'classification': classify(total), 'details': details}
