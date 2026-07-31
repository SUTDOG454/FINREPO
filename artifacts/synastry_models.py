from __future__ import annotations
from typing import List, Optional, Literal, Dict
from pydantic import BaseModel, Field, conint, confloat

ZodiacType = Literal['tropical', 'sidereal']
HouseSystem = Literal['Placidus', 'Equal', 'WholeSign', 'Koch', 'Regiomontanus', 'Campanus', 'Topocentric']
ReferenceFrame = Literal['natal', 'synastry', 'composite', 'davison', 'harmonic', 'magi', 'uranian']

class OrbRules(BaseModel):
    best_orb_max: confloat(ge=0)
    strong_orb_max: confloat(ge=0)
    preferred_orb_max: confloat(ge=0)
    secondary_orb_max: confloat(ge=0)

class PrimaryNode(BaseModel):
    name: Literal['VE/CU']
    role: Literal['Domestic Soul / Core Marriage Bond']
    base_weight: confloat(ge=1.10, le=1.60)
    orb_rules: OrbRules

class ModifierNode(BaseModel):
    name: Literal['MO/VE/CU','SA/VE/CU','UR/VE/CU','HA/VE/CU','JU/VE/CU','AR/VE/CU']
    role: str
    weight_modifier: confloat(ge=0.70, le=1.40)
    orb_profile: Optional[Literal['tight','standard','broad','public_amplifier']] = None

class RelationshipMarriageTree(BaseModel):
    core_archetype: Literal['Social Synthesis and Partnership']
    primary_axis: Literal['VE/CU']
    formula_logic: Literal['VE + CU - AR = Focal Point']
    primary_node: PrimaryNode
    modifier_nodes: List[ModifierNode]
    interpretation_nodes: Dict[str, str]
    scoring_behavior: Optional[Dict[str, float]] = None

class ChartContext(BaseModel):
    zodiac_type: ZodiacType
    house_system: HouseSystem
    reference_frame: ReferenceFrame
    ayanamsa: Optional[str] = None
    orb_standard: Optional[str] = None

class EngineModel(BaseModel):
    engine_id: str
    engine_name: str
    engine_version: str
    chart_context: ChartContext
    relationship_marriage_tree: RelationshipMarriageTree
