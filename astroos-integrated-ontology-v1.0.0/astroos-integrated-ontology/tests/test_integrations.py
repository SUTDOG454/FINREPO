
from astroos.ontology import infer
from packages.astro_integrations import to_astroos_v3,to_afe_v6_5,to_uafm_v8_0

def test_integrations():
    result=infer({"schema_version":"AstroSchema.v3","aspects":[{"type":"trine","orb_distance":1}]})
    assert to_astroos_v3(result)["compatible"]
    assert to_afe_v6_5(result)["compatible"]
    assert to_uafm_v8_0(result)["compatible"]
