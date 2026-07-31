from packages.astro_inference.engine import load_rules
class SexualArchetypeOSAdapterAdapter:
    domain = "SexualArchetypeOS"
    def rules(self):
        return [r for r in load_rules() if r["domain"] == self.domain]
