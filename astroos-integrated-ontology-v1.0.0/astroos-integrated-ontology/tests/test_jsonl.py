
import json
from pathlib import Path

def test_jsonl_records_parse_and_have_common_contract():
    for path in Path("ontology/rules").glob("*.jsonl"):
        for line in path.read_text(encoding="utf-8").splitlines():
            if not line.strip(): continue
            r=json.loads(line)
            for key in ["rule_id","domain","activation","claim","evidence","confidence","provenance"]:
                assert key in r
            assert r["status"] in {"active","experimental","deprecated"}
            assert 0 <= r["confidence"]["score"] <= 1
