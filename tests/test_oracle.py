"""Python oracle and volumes: parity with the anchors, identity with the vendored engine, rebuilds.

Run: python -I -m unittest discover -s tests -v
"""
import json
import subprocess
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.dont_write_bytecode = True  # importing vendored modules must not write into vendor/
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "vendor" / "payout-math" / "scripts"))

import oracle  # noqa: E402
import generate_universe as gu  # noqa: E402  vendored, unchanged: the reference arithmetic

PARITY_CENTS = 39_650_876
VOLUMES = json.loads((ROOT / "src/lib/data/volumes.json").read_text(encoding="utf-8"))
EARNED = json.loads((ROOT / "vendor/reserve-math/build/earned.json").read_text(encoding="utf-8"))
RESULTS = json.loads((ROOT / "vendor/payout-math/build/results.json").read_text(encoding="utf-8"))


def quarter(v, baseline=None, enrolled=True):
    return {"quarter": 1, "volume_cents": v, "baseline_cents": baseline, "enrolled": enrolled}


class Parity(unittest.TestCase):
    def test_published_design_reproduces_parity_total(self):
        total = sum(sum(v) for v in oracle.score(oracle.published_design()).values())
        self.assertEqual(total, PARITY_CENTS)

    def test_published_design_reproduces_every_distributor_quarter(self):
        scored = oracle.score(oracle.published_design())
        rows = [r for r in EARNED["rows"] if r["program"] == "volume_rebate"]
        self.assertEqual(len(rows), 20)
        for r in rows:
            for q in range(4):
                with self.subTest(member=r["member_id"], quarter=q + 1):
                    self.assertEqual(scored[r["member_id"]][q], r["in_quarter_cents"][str(q + 1)])

    def test_published_design_is_read_from_the_vendored_parameters(self):
        self.assertEqual(oracle.published_design(), {
            "thresholds": [5_070_000, 16_380_000, 32_760_000],
            "rates_ppm": [17_500, 32_500, 52_500],
            "methods": ["retroactive", "retroactive", "incremental"],
            "growth_ppm": 7_500,
            "hurdle_pct": 113,
        })


class IdentityWithVendoredEngine(unittest.TestCase):
    """Where the vendored engine can express a design, the oracle must equal it."""

    def volumes_to_probe(self):
        edges = []
        for t in gu.TIERS[1:]:
            c = 100 * t["threshold_usd"]
            edges += [c - 1, c, c + 1]
        real = [q["volume_cents"] for d in VOLUMES["distributors"] for q in d["quarters"]]
        return sorted(set(edges + real + [0, 1, 40_000_000, 44_137_719, 99_999_999]))

    def test_published_mix_equals_correct_rebate(self):
        pub = oracle.published_design()
        for v in self.volumes_to_probe():
            with self.subTest(v=v):
                self.assertEqual(oracle.rule_pays(oracle.tier_of(v, pub), v, pub),
                                 gu.correct_rebate(v, gu.tier_for(v)))

    def test_all_incremental_equals_graduated_rebate_cents(self):
        design = {**oracle.published_design(), "methods": ["incremental"] * 3}
        for v in self.volumes_to_probe():
            with self.subTest(v=v):
                self.assertEqual(oracle.rule_pays(oracle.tier_of(v, design), v, design),
                                 gu.rebate_cents(v, gu.tier_for(v), "incremental"))

    def test_all_retroactive_equals_retroactive_rebate_cents(self):
        design = {**oracle.published_design(), "methods": ["retroactive"] * 3}
        for v in self.volumes_to_probe():
            with self.subTest(v=v):
                self.assertEqual(oracle.rule_pays(oracle.tier_of(v, design), v, design),
                                 gu.rebate_cents(v, gu.tier_for(v), "retroactive"))

    def test_growth_equals_growth_cents(self):
        pub = oracle.published_design()
        for base in (None, 0, 10_000_000):
            for v in (0, 11_299_999, 11_300_000, 11_300_001, 30_000_000):
                with self.subTest(v=v, base=base):
                    self.assertEqual(oracle.growth_pays(v, base, pub), gu.growth_cents(v, base))


class HandComputed(unittest.TestCase):
    """Values worked by hand from RULES section 1, not produced by any engine."""

    pub = oracle.published_design()

    def test_tier4_quarter_of_400000_pays_tier3_on_the_first_327600_plus_5_25_above(self):
        # 3.25% of $327,600 = $10,647.00 ; 5.25% of $72,400 = $3,801.00
        self.assertEqual(oracle.quarter_payout(quarter(40_000_000), self.pub), 1_064_700 + 380_100)

    def test_threshold_is_equal_to_or_greater_than(self):
        self.assertEqual(oracle.quarter_payout(quarter(5_069_999), self.pub), 0)
        self.assertEqual(oracle.quarter_payout(quarter(5_070_000), self.pub), 88_725)  # 1.75% of $50,700

    def test_growth_at_exactly_113_percent_pays_and_one_cent_under_does_not(self):
        base = 10_000_000  # $100,000 baseline -> hurdle at $113,000
        at = oracle.quarter_payout(quarter(11_300_000, base), self.pub)
        under = oracle.quarter_payout(quarter(11_299_999, base), self.pub)
        self.assertEqual(at, 197_750 + 84_750)  # 1.75% + 0.75% of $113,000
        self.assertEqual(under, 11_299_999 * 17_500 // 1_000_000)

    def test_incremental_tier_at_its_own_threshold_pays_the_lower_rule_there(self):
        design = {**self.pub, "methods": ["retroactive", "incremental", "incremental"]}
        # at $163,800 exactly, tier 3 incremental pays P_2($163,800) = 1.75% x $163,800 = $2,866.50
        self.assertEqual(oracle.quarter_payout(quarter(16_380_000), design), 286_650)

    def test_not_enrolled_pays_nothing(self):
        self.assertEqual(oracle.quarter_payout(quarter(40_000_000, enrolled=False), self.pub), 0)

    def test_rate_parsing_never_uses_binary_floats(self):
        self.assertEqual(oracle.pct_to_ppm("1.75"), 17_500)
        self.assertEqual(oracle.pct_to_ppm("0.05"), 500)
        self.assertEqual(oracle.pct_to_ppm("10"), 100_000)


def member(mid, volume, baseline=None, enrolled=(True, True, True, True)):
    return {"id": mid, "name": mid, "quarters": [
        {"quarter": i + 1, "volume_cents": volume, "baseline_cents": baseline, "enrolled": enrolled[i]}
        for i in range(4)]}


class AnnualHandComputed(unittest.TestCase):
    """RULES section 8, worked by hand. Published rates and methods; annual thresholds at 4x the
    quarterly ones: $202,800 / $655,200 / $1,310,400."""

    design = {**oracle.published_design(), "thresholds": [20_280_000, 65_520_000, 131_040_000], "reset": "annual"}
    fixture = {"distributors": [
        member("A", 6_000_000, baseline=5_000_000),   # $240,000 a year against a $200,000 baseline
        member("B", 15_000_000),                       # $600,000 a year, no baseline
        member("C", 35_000_000),                       # $1,400,000 a year
        member("D", 35_000_000, enrolled=(True, True, False, True)),
    ]}

    def test_tier2_retroactive_plus_growth_on_the_year(self):
        # 1.75% of $240,000 = $4,200.00 ; $240,000 >= 113% of $200,000 = $226,000, so 0.75% = $1,800.00
        self.assertEqual(oracle.score(self.design, self.fixture)["A"], [420_000 + 180_000])

    def test_no_growth_without_a_baseline_for_every_quarter(self):
        # 1.75% of $600,000 = $10,500.00
        self.assertEqual(oracle.score(self.design, self.fixture)["B"], [1_050_000])

    def test_tier4_incremental_on_the_year(self):
        # 3.25% of $1,310,400 = $42,588.00 ; 5.25% of $89,600 = $4,704.00
        self.assertEqual(oracle.score(self.design, self.fixture)["C"], [4_258_800 + 470_400])

    def test_not_enrolled_for_all_four_quarters_pays_nothing(self):
        self.assertEqual(oracle.score(self.design, self.fixture)["D"], [0])

    def test_annual_thresholds_reach_past_the_quarterly_maximum(self):
        ok = {**self.design, "thresholds": [20_280_000, 65_520_000, 280_000_000]}
        oracle.score(ok, self.fixture)
        with self.assertRaises(ValueError):
            oracle.score({**ok, "thresholds": [20_280_000, 65_520_000, 280_010_000]}, self.fixture)

    def test_an_unknown_reset_is_rejected(self):
        with self.assertRaises(ValueError):
            oracle.score({**self.design, "reset": "monthly"}, self.fixture)


class Constraints(unittest.TestCase):
    def test_rejects_thresholds_out_of_order(self):
        bad = {**oracle.published_design(), "thresholds": [16_380_000, 5_070_000, 32_760_000]}
        with self.assertRaises(ValueError):
            oracle.score(bad)

    def test_rejects_descending_rates(self):
        bad = {**oracle.published_design(), "rates_ppm": [32_500, 17_500, 52_500]}
        with self.assertRaises(ValueError):
            oracle.score(bad)


class Volumes(unittest.TestCase):
    def test_volume_matches_payout_math_for_every_flagged_statement(self):
        vol = {(d["id"], q["quarter"]): q["volume_cents"] for d in VOLUMES["distributors"] for q in d["quarters"]}
        flagged = [f for f in RESULTS["flagged"] if f.get("record_type") == "statement"]
        self.assertGreater(len(flagged), 0)
        for f in flagged:
            k = (f["record_id"].split("-Q")[0], int(f["record_id"].split("-Q")[1]))
            with self.subTest(statement=f["record_id"]):
                self.assertEqual(vol[k], f["detail"]["qualifying_volume_cents"])

    def test_volumes_have_no_floats(self):
        for d in VOLUMES["distributors"]:
            for q in d["quarters"]:
                self.assertIsInstance(q["volume_cents"], int)

    def test_rebuilds_are_byte_identical(self):
        for script, out in (("build_volumes.py", "src/lib/data/volumes.json"),
                            ("oracle.py", "tests/golden/oracle-designs.json")):
            before = (ROOT / out).read_bytes()
            subprocess.run([sys.executable, "-I", str(ROOT / "scripts" / script)], check=True, capture_output=True)
            self.assertEqual((ROOT / out).read_bytes(), before, f"{script} did not rebuild {out} byte for byte")


if __name__ == "__main__":
    unittest.main()
