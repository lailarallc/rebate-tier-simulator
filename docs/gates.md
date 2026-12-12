# Gates

## Readiness gate (U1-U5): PASS locally, 2026-12-12

Run on Windows 11, Node 22 `node --test`, Python 3.13 `python -I -m unittest`. Branch
`build/readiness`. **Not yet run in CI**: the workflow is U6. The definition-of-done line "all green
in CI" stays open until U6 runs these same commands.

Commands: `npm test` (node, 73 tests) and `npm run test:py` (Python, 24 tests).

| Check | Test | Result |
|---|---|---|
| Vendored Payout Math @557ac5c matches MANIFEST, every file | `tests/test_vendor.py`, `tests/vendor.test.mjs` | pass |
| Vendored Reserve Math earned.json @751073d matches MANIFEST | same | pass |
| `planted.csv` absent; `vendor/` is `-text` | same | pass |
| Anchor A2 (Payout Math tier family) nets to 39,650,876 | `tests/test_vendor.py` | pass |
| Anchor A3 (Reserve Math earned) totals 39,650,876 over 20 rows | `tests/test_vendor.py` | pass |
| Python oracle: parity total 39,650,876 cents ($396,508.76) | `tests/test_oracle.py` | pass |
| Python oracle: all 80 distributor-quarters equal earned.json | `tests/test_oracle.py` | pass |
| Oracle equals vendored `correct_rebate`, `rebate_cents` (both methods), `growth_cents` at every threshold edge and every real volume | `tests/test_oracle.py` | pass |
| Volumes equal Payout Math's `qualifying_volume_cents` on every flagged statement | `tests/test_oracle.py` | pass |
| `volumes.json` and `oracle-designs.json` rebuild byte for byte | `tests/test_oracle.py` | pass |
| JS engine: 18 hand-worked vectors (written before the engine) | `tests/engine.test.mjs` | pass |
| JS engine: constraint rejection (11 bad designs), floorDiv, rate parsing | `tests/engine.test.mjs` | pass |
| **JS parity total to the cent** | `tests/parity.test.mjs` | pass |
| **JS parity per distributor-quarter (80) and per distributor full year (20)** | `tests/parity.test.mjs` | pass |
| **JS equals Python oracle on 66 designs x 80 quarters** (6 named, 60 seeded; seed from SHA-256 of a fixed string) | `tests/parity.test.mjs` | pass |
| Invariant 1: raising any rate never lowers total (400 designs) | `tests/invariants.test.mjs` | pass |
| Invariant 2: all retroactive, raising a threshold never raises total (400) | `tests/invariants.test.mjs` | pass |
| Invariant 3: retroactive to incremental never raises any member's payout (400 designs, >400 switches) | `tests/invariants.test.mjs` | pass |
| Invariant 4: reset reproduces parity exactly | `tests/invariants.test.mjs` | pass |
| Invariant 5: same URL, byte-identical output | `tests/invariants.test.mjs`, `tests/determinism.test.mjs` | pass |
| URL codec: round trips, 12 broken URLs fall back with a reason, debounce, throttled replaceState | `tests/url.test.mjs` | pass |

### Mutation check (2026-12-12)

Each seeded bug was applied to `src/lib/engine/payout.js` alone, the node suite run, and the file
restored. All five turned the suite red.

| Mutation | Failing tests |
|---|---|
| threshold `>=` becomes `>` | 5 |
| floor becomes round | 8 |
| incremental base taken at `v`, not at `T_k` | 7 |
| within reach at 80%, not 90% | 1 |
| growth hurdle `>` instead of `>=` | 1 |

The last two are each caught by one hand vector only. Adequate for the gate; U9 (cliff map) adds
coverage on within reach.

## Design gate (U11)

Not started.
