
from packages.astro_inference.engine import load_rules
def test_provenance_references_are_nonempty():
    for r in load_rules():
        assert r["provenance"]
        assert all(isinstance(x,str) for x in r["provenance"])
