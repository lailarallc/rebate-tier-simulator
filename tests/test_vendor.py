"""Vendored sources: hashes, file set, exclusions, and anchor agreement (ANCHORS A1-A3).

Run: python -I -m unittest discover -s tests -v
"""
import hashlib
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VENDOR = ROOT / "vendor"


def manifest(name):
    return json.loads((VENDOR / name / "MANIFEST.json").read_text(encoding="utf-8"))


class Vendored(unittest.TestCase):
    def check_tree(self, name, commit_prefix):
        m = manifest(name)
        root = VENDOR / name
        self.assertTrue(m["source_commit"].startswith(commit_prefix))
        on_disk = {p.relative_to(root).as_posix() for p in root.rglob("*")
                   if p.is_file() and p.name != "MANIFEST.json"}
        self.assertEqual(on_disk, set(m["sha256"]), f"{name}: vendored file set differs from MANIFEST")
        for rel, want in m["sha256"].items():
            got = hashlib.sha256((root / rel).read_bytes()).hexdigest()
            self.assertEqual(got, want, f"{name}/{rel} drifted from its pinned hash")

    def test_payout_math_matches_manifest(self):
        self.check_tree("payout-math", "557ac5c")

    def test_reserve_math_matches_manifest(self):
        self.check_tree("reserve-math", "751073d")

    def test_planted_truth_is_not_vendored(self):
        self.assertFalse((VENDOR / "payout-math" / "data" / "planted.csv").exists())

    def test_line_endings_are_not_converted(self):
        self.assertIn("* -text", (VENDOR / ".gitattributes").read_text(encoding="utf-8"))


class Anchors(unittest.TestCase):
    PARITY_CENTS = 39_650_876

    def test_a2_payout_math_tier_family_nets_to_parity(self):
        t = json.loads((VENDOR / "payout-math/build/results.json").read_text(encoding="utf-8"))["families"]["tier"]
        self.assertEqual((t["paid_cents"], t["over_cents"], t["under_cents"]), (40_197_121, 966_694, 420_449))
        self.assertEqual(t["paid_cents"] - t["over_cents"] + t["under_cents"], self.PARITY_CENTS)

    def test_a3_reserve_math_year_end_equals_parity(self):
        e = json.loads((VENDOR / "reserve-math/build/earned.json").read_text(encoding="utf-8"))
        self.assertEqual(e["programs"]["volume_rebate"]["to_date_cents"]["4"], self.PARITY_CENTS)
        rows = [r for r in e["rows"] if r["program"] == "volume_rebate"]
        self.assertEqual(len(rows), 20)
        self.assertEqual(sum(sum(r["in_quarter_cents"].values()) for r in rows), self.PARITY_CENTS)


if __name__ == "__main__":
    unittest.main()
