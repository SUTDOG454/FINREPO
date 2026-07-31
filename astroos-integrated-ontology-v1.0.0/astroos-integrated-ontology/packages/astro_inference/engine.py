
from __future__ import annotations
from dataclasses import dataclass
from pathlib import Path
import json, hashlib

ROOT = Path(__file__).resolve().parents[2]
RULE_DIR = ROOT / "ontology" / "rules"

DOMAINS = [
    "AspectOS","SexualArchetypeOS","KamaOS","ChakraOS",
    "KundaliniOS","FateThreadOS","MarriageOS","SynastrySpecialCasesOS"
]
FILES = {
    "AspectOS":"aspectos.jsonl",
    "SexualArchetypeOS":"sexual_archetypeos.jsonl",
    "KamaOS":"kamaos.jsonl",
    "ChakraOS":"chakraos.jsonl",
    "KundaliniOS":"kundalinios.jsonl",
    "FateThreadOS":"fatethreados.jsonl",
    "MarriageOS":"marriageos.jsonl",
    "SynastrySpecialCasesOS":"synastry_special_casesos.jsonl",
}

def load_rules():
    rules=[]
    for domain in DOMAINS:
        path=RULE_DIR/FILES[domain]
        with path.open(encoding="utf-8") as f:
            for line in f:
                if line.strip():
                    rules.append(json.loads(line))
    return rules

def _get(chart, dotted):
    cur=chart
    for part in dotted.split("."):
        if isinstance(cur,dict) and part in cur:
            cur=cur[part]
        else:
            return None
    return cur

def _flatten(chart):
    out={}
    def walk(x,prefix=""):
        if isinstance(x,dict):
            for k,v in x.items(): walk(v,f"{prefix}.{k}" if prefix else k)
        elif isinstance(x,list):
            for i,v in enumerate(x): walk(v,f"{prefix}[{i}]")
        else: out[prefix]=x
    walk(chart)
    return out

def _condition_matches(cond, chart, flat):
    field=cond["field"]
    value=_get(chart,field)
    if value is None:
        candidates=[v for k,v in flat.items() if k.endswith(field)]
        value=candidates[0] if candidates else None
    op=cond["operator"]
    expected=cond.get("value")
    if op=="==": return value==expected
    if op==">=": return value is not None and value>=expected
    if op=="<=": return value is not None and value<=expected
    if op==">": return value is not None and value>expected
    if op=="<": return value is not None and value<expected
    if op=="in": return value in expected if value is not None else False
    return False

def _matches(rule, chart, flat):
    conditions=rule["activation"].get("conditions",[])
    if not conditions: return False
    return all(_condition_matches(c,chart,flat) for c in conditions)

def infer(chart, context=None):
    context=context or {}
    canonical=dict(chart)
    canonical.setdefault("schema_version","AstroSchema.v3")
    payload=json.dumps(canonical,sort_keys=True,separators=(",",":"),ensure_ascii=False)
    input_hash=hashlib.sha256(payload.encode()).hexdigest()
    rules=load_rules()
    flat=_flatten(canonical)
    inferences=[]
    activations=[]
    claims=[]
    evidence=[]
    features=[]
    events=[]
    hypotheses=[]

    for r in rules:
        if _matches(r,canonical,flat):
            rid=r["rule_id"]
            activations.append({
                "activation_id":rid+".activation","domain":r["domain"],
                "rule_id":rid,"conditions":r["activation"]["conditions"]
            })
            base=float(r["confidence"]["score"])
            iid="inference."+rid
            eid=rid+".evidence.chart"
            inferences.append({
                "inference_id":iid,"domain":r["domain"],
                "claim_id":r["claim"]["claim_id"],
                "confidence":base,"evidence_ids":[eid],
                "rule_id":rid
            })
            claims.append(r["claim"])
            evidence.append({"evidence_id":eid,"type":"chart_feature","value":{"input_hash":input_hash}})
            features.append({
                "feature_id":"feature."+rid,
                "source_inference_id":iid,
                "name":r["rule_type"],
                "value":{"domain":r["domain"],"rule_id":rid}
            })
            events.append({
                "event_id":"event."+rid,
                "event_type":r["rule_type"],
                "source_inference_ids":[iid]
            })

    confidence = round(
        sum(x["confidence"] for x in inferences)/len(inferences), 6
    ) if inferences else 0.0

    for i in inferences:
        hypotheses.append({
            "hypothesis_id":"hypothesis."+i["inference_id"],
            "statement":next(c["text"] for c in claims if c["claim_id"]==i["claim_id"]),
            "status":"candidate"
        })

    return {
        "schema_version":"AstroSchema.v4",
        "canonical_schema":"AstroSchema.v3",
        "ontology_package":"AstroOS-Integrated-Ontology",
        "ontology_version":"1.0.0",
        "engine_version":"AstroOS-v3",
        "input_hash":input_hash,
        "inference_id":"infer."+input_hash[:16],
        "modules":DOMAINS,
        "activations":activations,
        "claims":claims,
        "evidence":evidence,
        "inferences":inferences,
        "events":events,
        "features":features,
        "hypotheses":hypotheses,
        "provenance_graph":{
            "nodes":[x["provenance_id"] for x in load_provenance()],
            "edges":[]
        },
        "confidence":{
            "score":confidence,
            "method":"mean_active_rule_confidence",
            "modifiers":["deterministic_rule_activation"]
        },
        "compatibility":{
            "astro_schema_v3":True,
            "afe_v6_5":True,
            "uafm_v8_0":True,
            "astroos_v3":True
        }
    }

def load_provenance():
    p=ROOT/"ontology/provenance/provenance_nodes.jsonl"
    return [json.loads(x) for x in p.read_text(encoding="utf-8").splitlines() if x.strip()]
