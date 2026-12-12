"""Build the browser's data file: qualifying volume per distributor-quarter, 2024 baselines, enrollment.

Reimplements the B3 netting and B1 enrollment test exactly as the vendored Payout Math
`validate_statements` does them (its local `qual` dict is not returned), reading the vendored data
through the vendored reader. Integer cents only. Rebuilds byte-identically.

Run: python -I scripts/build_volumes.py
"""
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR_SCRIPTS = ROOT / "vendor" / "payout-math" / "scripts"
OUT = ROOT / "src" / "lib" / "data" / "volumes.json"

sys.dont_write_bytecode = True  # importing vendored modules must not write into vendor/
sys.path.insert(0, str(VENDOR_SCRIPTS))
import validate as pm  # noqa: E402  vendored, unchanged; used for its reader and constants
from generate_universe import NON_B1, YEAR  # noqa: E402


def quarter_of(iso):
    return (date.fromisoformat(iso).month - 1) // 3 + 1


def build():
    dists = pm.read("distributors.csv")
    equip, ret = {}, {}
    for r in pm.read("purchase_lines.csv"):
        if r["sku"] in NON_B1:  # B3.3: parts, accessories, controls, freight never count
            continue
        k = (r["distributor_id"], quarter_of(r["invoice_date"]))
        equip[k] = equip.get(k, 0) + int(r["amount_cents"])
    for r in pm.read("return_credits.csv"):  # B3.2: minus returns credited in the quarter
        k = (r["distributor_id"], quarter_of(r["credit_date"]))
        ret[k] = ret.get(k, 0) + int(r["amount_cents"])
    baseline = {(r["distributor_id"], int(r["quarter"])): int(r["qualifying_volume_cents"])
                for r in pm.read("baselines_2024.csv")}
    statement_keys = {(s["distributor_id"], int(s["quarter"])) for s in pm.read("rebate_statements.csv")}

    distributors = []
    for d in sorted(dists, key=lambda r: r["distributor_id"]):
        did = d["distributor_id"]
        quarters = []
        for q in (1, 2, 3, 4):
            k = (did, q)
            if k not in statement_keys:
                raise SystemExit(f"no 2025 statement for {did} Q{q}; the universe is not the one pinned")
            enrolled = date.fromisoformat(d["enrollment_date"]) <= date(YEAR, 3 * (q - 1) + 1, 1)
            quarters.append({
                "quarter": q,
                "volume_cents": equip.get(k, 0) - ret.get(k, 0),
                "baseline_cents": baseline.get(k),
                "enrolled": enrolled,
            })
        distributors.append({"id": did, "name": d["name"], "quarters": quarters})

    return {
        "schema_version": 1,
        "program_year": YEAR,
        "source": "lailarallc/rebate-payout-validator @ 557ac5c (vendor/payout-math), rules B1 and B3",
        "distributors": distributors,
    }


def main():
    OUT.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(build(), indent=1, sort_keys=True, ensure_ascii=True) + "\n"
    OUT.write_bytes(text.encode("ascii"))
    print(f"wrote {OUT.relative_to(ROOT).as_posix()}")


if __name__ == "__main__":
    main()
