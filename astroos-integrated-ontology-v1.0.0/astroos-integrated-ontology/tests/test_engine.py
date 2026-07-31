
import json
from pathlib import Path
from astroos.ontology import infer
from packages.astro_inference.engine import load_rules, DOMAINS

def fixture(name):
    return json.loads((Path("tests/fixtures")/name).read_text())

def test_all_eight_domains_registered():
    assert len(DOMAINS) == 8

def test_rules_load():
    rules=load_rules()
    assert len(rules) >= 50
    assert len({r["rule_id"] for r in rules}) == len(rules)

def test_conjunction_activation():
    result=infer(fixture("basic_aspect.json"))
    assert any(x["domain"]=="AspectOS" for x in result["inferences"])

def test_scorpio_activation():
    result=infer(fixture("scorpio_archetype.json"))
    assert any(x["domain"]=="SexualArchetypeOS" for x in result["inferences"])

def test_kama_activation():
    result=infer(fixture("kama_8th.json"))
    assert any(x["domain"]=="KamaOS" for x in result["inferences"])

def test_chakra_activation():
    result=infer(fixture("venus_chakra.json"))
    assert any(x["domain"]=="ChakraOS" for x in result["inferences"])

def test_kundalini_activation():
    result=infer(fixture("saturn_return.json"))
    assert any(x["domain"]=="KundaliniOS" for x in result["inferences"])

def test_fate_activation():
    result=infer(fixture("fate_atropos.json"))
    assert any(x["domain"]=="FateThreadOS" for x in result["inferences"])

def test_marriage_activation():
    result=infer(fixture("marriage_delay.json"))
    assert any(x["domain"]=="MarriageOS" for x in result["inferences"])

def test_synastry_activation():
    result=infer(fixture("lilith_mc.json"))
    assert any(x["domain"]=="SynastrySpecialCasesOS" for x in result["inferences"])

def test_integrated_pipeline():
    result=infer(fixture("integrated_case.json"))
    domains={x["domain"] for x in result["inferences"]}
    assert "AspectOS" in domains
    assert "SexualArchetypeOS" in domains
    assert "ChakraOS" in domains
    assert "KundaliniOS" in domains
    assert "FateThreadOS" in domains
    assert "MarriageOS" in domains
    assert "SynastrySpecialCasesOS" in domains
    assert result["compatibility"]["astro_schema_v3"] is True
    assert len(result["features"]) == len(result["inferences"])
    assert len(result["events"]) == len(result["inferences"])

def test_deterministic():
    chart=fixture("integrated_case.json")
    assert infer(chart)==infer(chart)
