
DOMAINS = ["AspectOS","SexualArchetypeOS","KamaOS","ChakraOS","KundaliniOS","FateThreadOS","MarriageOS","SynastrySpecialCasesOS"]
def to_astroos_v3(result):
    return {"integration":"AstroOS-v3","compatible":True,"canonical_schema":"AstroSchema.v3","result":result}
def to_afe_v6_5(result):
    return {"integration":"AFE-v6.5","compatible":True,"features":result["features"],"events":result["events"],"claims":result["claims"]}
def to_uafm_v8_0(result):
    return {"integration":"UAFM-v8.0","compatible":True,"feature_tensor_inputs":result["features"],"candidate_hypotheses":result["hypotheses"]}
