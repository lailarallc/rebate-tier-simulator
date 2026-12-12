"""Python oracle: scores any valid design per docs/RULES.md section 1, on the vendored volumes.

The published design is read from the vendored parameters.json, and the oracle's arithmetic is
cross-checked against the vendored engine functions (tests/test_oracle.py). For designs the
vendored engine cannot express, this module is the reference the JS engine must match.

Writes tests/golden/oracle-designs.json: a fixed, seeded set of designs with every
distributor-quarter payout (one payout per distributor for annual-reset designs). The JS parity test reads it; Python never imports JS, JS never
imports Python.

Run: python -I scripts/oracle.py
"""
import hashlib
import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARAMS = json.loads((ROOT / "vendor/payout-math/rules/parameters.json").read_text(encoding="utf-8"))
VOLUMES = json.loads((ROOT / "src/lib/data/volumes.json").read_text(encoding="utf-8"))
GOLDEN = ROOT / "tests" / "golden" / "oracle-designs.json"

MILLION = 1_000_000
SEED_STRING = "rebate-tier-simulator/oracle-designs/v1"
N_RANDOM = 60

# RULES section 3, in engine units (cents, millionths, percent)
T_STEP, T_MIN, T_MAX = 10_000, 10_000, 70_000_000
T_MAX_ANNUAL = 280_000_000  # RULES section 8
N_RANDOM_ANNUAL = 20
R_STEP, R_MAX = 500, 100_000
G_MAX = 30_000
H_MIN, H_MAX = 100, 150


def pct_to_ppm(text):
    """'1.75' -> 17500, from the decimal string, never via a binary float."""
    whole, _, frac = str(text).partition(".")
    frac = (frac + "0000")[:4]
    if len(str(text).partition(".")[2]) > 4:
        raise ValueError(f"rate {text} has more than 4 decimals")
    return int(whole) * 10_000 + int(frac)


def published_design():
    tiers = PARAMS["tiers"]
    return {
        "thresholds": [100 * t["threshold_usd"] for t in tiers[1:]],
        "rates_ppm": [pct_to_ppm(repr(t["rate_pct"])) for t in tiers[1:]],
        "methods": [t["method"] for t in tiers[1:]],
        "growth_ppm": pct_to_ppm(repr(PARAMS["growth_bonus_pct"])),
        "hurdle_pct": PARAMS["growth_threshold_pct"],
    }


def is_annual(design):
    return design.get("reset") == "annual"


def validate(design):
    t, r = design["thresholds"], design["rates_ppm"]
    t_max = T_MAX_ANNUAL if is_annual(design) else T_MAX
    ok = (
        design.get("reset", "quarterly") in ("quarterly", "annual")
        and len(t) == 3 and len(r) == 3 and len(design["methods"]) == 3
        and all(T_MIN <= x <= t_max and x % T_STEP == 0 for x in t)
        and t[0] < t[1] < t[2]
        and all(0 <= x <= R_MAX and x % R_STEP == 0 for x in r)
        and r[0] <= r[1] <= r[2]
        and all(m in ("retroactive", "incremental") for m in design["methods"])
        and 0 <= design["growth_ppm"] <= G_MAX and design["growth_ppm"] % R_STEP == 0
        and H_MIN <= design["hurdle_pct"] <= H_MAX
    )
    if not ok:
        raise ValueError(f"invalid design: {design}")


def tier_of(v, design):
    tier = 1
    for k, threshold in enumerate(design["thresholds"], start=2):
        if v >= threshold:
            tier = k
    return tier


def rule_pays(k, x, design):
    """P_k(x): what tier k's own rate and method pay at volume x (RULES 1.2)."""
    if k == 1:
        return 0
    rate = design["rates_ppm"][k - 2]
    if design["methods"][k - 2] == "retroactive":
        return x * rate // MILLION
    t_k = design["thresholds"][k - 2]
    return rule_pays(k - 1, t_k, design) + (x - t_k) * rate // MILLION


def growth_pays(v, baseline, design):
    if not baseline or baseline <= 0:
        return 0
    if v * 100 >= baseline * design["hurdle_pct"]:
        return v * design["growth_ppm"] // MILLION
    return 0


def quarter_payout(q, design):
    if not q["enrolled"]:
        return 0
    v = q["volume_cents"]
    return rule_pays(tier_of(v, design), v, design) + growth_pays(v, q["baseline_cents"], design)


def year_of(distributor):
    """RULES section 8: the four quarters as one period. No growth unless every quarter has a
    baseline; enrolled only if enrolled in all four."""
    qs = distributor["quarters"]
    baselines = [q["baseline_cents"] for q in qs]
    return {
        "quarter": 0,
        "volume_cents": sum(q["volume_cents"] for q in qs),
        "baseline_cents": sum(baselines) if all(b and b > 0 for b in baselines) else None,
        "enrolled": all(q["enrolled"] for q in qs),
    }


def score(design, volumes=VOLUMES):
    """Payouts per distributor: four quarters, or one year when the reset is annual."""
    validate(design)
    if is_annual(design):
        return {d["id"]: [quarter_payout(year_of(d), design)] for d in volumes["distributors"]}
    return {d["id"]: [quarter_payout(q, design) for q in d["quarters"]] for d in volumes["distributors"]}


def random_design(rng, t_max=T_MAX):
    t = sorted(rng.sample(range(T_MIN // T_STEP, t_max // T_STEP + 1), 3))
    r = sorted(rng.randint(0, R_MAX // R_STEP) * R_STEP for _ in range(3))
    return {
        "thresholds": [x * T_STEP for x in t],
        "rates_ppm": r,
        "methods": [rng.choice(["retroactive", "incremental"]) for _ in range(3)],
        "growth_ppm": rng.randint(0, G_MAX // R_STEP) * R_STEP,
        "hurdle_pct": rng.randint(H_MIN, H_MAX),
    }


def golden_designs():
    seed = int.from_bytes(hashlib.sha256(SEED_STRING.encode()).digest(), "big") % 2**32
    rng = random.Random(seed)
    pub = published_design()
    named = [
        ("published", pub),
        ("all-retroactive", {**pub, "methods": ["retroactive"] * 3}),
        ("all-incremental", {**pub, "methods": ["incremental"] * 3}),
        ("tier2-incremental-only", {**pub, "methods": ["incremental", "retroactive", "incremental"]}),
        ("no-growth", {**pub, "growth_ppm": 0}),
        ("flat-rates", {**pub, "rates_ppm": [32_500] * 3}),
    ]
    designs = named + [(f"random-{i:02d}", random_design(rng)) for i in range(N_RANDOM)]
    # Annual reset (U10), drawn after the quarterly designs so those stay byte-identical.
    annual = {**pub, "thresholds": [4 * t for t in pub["thresholds"]], "reset": "annual"}
    designs += [
        ("annual-default", annual),
        ("annual-all-incremental", {**annual, "methods": ["incremental"] * 3}),
    ] + [(f"annual-random-{i:02d}", {**random_design(rng, T_MAX_ANNUAL), "reset": "annual"})
         for i in range(N_RANDOM_ANNUAL)]
    return seed, designs


def main():
    seed, designs = golden_designs()
    out = {
        "seed_string": SEED_STRING,
        "seed": seed,
        "designs": [{"name": n, "design": d, "payouts": score(d)} for n, d in designs],
    }
    GOLDEN.parent.mkdir(parents=True, exist_ok=True)
    GOLDEN.write_bytes((json.dumps(out, sort_keys=True, separators=(",", ":")) + "\n").encode("ascii"))
    print(f"wrote {GOLDEN.relative_to(ROOT).as_posix()}: {len(designs)} designs, seed {seed}")


if __name__ == "__main__":
    main()
