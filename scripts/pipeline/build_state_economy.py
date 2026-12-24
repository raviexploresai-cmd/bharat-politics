"""Turn the EAC-PM working paper's two tables (state share of GDP, relative income per person) into JSON for the state pages."""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
rows = [l.rstrip("\n").split("\t") for l in (ROOT / "data/curated/state-economy.tsv").read_text().splitlines() if l and not l.startswith("#")]
years = [int(h[:4]) for h in rows[0][3:]]
out = {"cites": ["eacpm-2024"], "years": years, "units": {}}
for measure, unit, scope, *vals in rows[1:]:
    u = out["units"].setdefault(unit, {"income": [], "share": [], "undividedTo": None})
    for y, v in zip(years, vals):
        if not v:
            continue
        # Where the paper gives both a combined and a separate row for one year, keep the row that describes the state as it then stood.
        old = next((p for p in u[measure] if p[0] == y), None)
        point = [2022 if v.endswith("*") else y, float(v.rstrip("*"))]
        if scope == "undivided":
            if measure == "income":
                u["undividedTo"] = max(u["undividedTo"] or 0, y)
                u[measure].append(point)
            continue
        if old:
            u[measure].remove(old)
        u[measure].append(point)
for u in out["units"].values():
    u["income"].sort()
    u["share"].sort()
path = ROOT / "src/data/state-economy.json"
path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
print(len(out["units"]), "units;", "bihar", out["units"]["bihar"])
