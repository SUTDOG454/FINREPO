
# AstroOS Integrated Ontology

Version 1.0.0

A single integrated ontology package containing AspectOS, SexualArchetypeOS, KamaOS, ChakraOS, KundaliniOS, FateThreadOS, MarriageOS, and SynastrySpecialCasesOS.

The eight domains share common contracts:

- Rule
- Claim
- Evidence
- Provenance
- Activation
- Inference
- Confidence

The public execution boundary is:

```python
from astroos.ontology.infer import infer
result = infer(chart)
```

The package preserves AstroSchema v3 as the canonical compatibility boundary while exposing a v4 ontology/inference envelope and adapters for AstroOS v3, AFE v6.5, and UAFM v8.0.

## Run

```bash
python -m pytest
```

## Deterministic pipeline

AstroSchema v3 chart
→ normalization
→ rule activation
→ eight domain adapters
→ claims/evidence
→ provenance graph
→ confidence
→ features/events/hypotheses
→ unified inference result.

This repository contains the supplied ontology material normalized into JSONL rule records. Interpretive and symbolic claims are explicitly classified in provenance rather than represented as empirical facts.
