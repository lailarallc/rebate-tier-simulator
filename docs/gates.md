# Gates

## Readiness gate (U1-U5): PASS locally and in CI, 2026-12-12

CI: the same suites pass in the verify job (PR #1 run 49029394850; main run 49029586729), which
also rebuilds `volumes.json` and the oracle goldens and fails on any byte difference.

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

## Design gate: PASS, 2026-12-12

Preview: **https://thresholdmath.pages.dev** (Pages project `thresholdmath`, deployed from main @
282e5f6 by run 49029586729). noindex in the page and the `X-Robots-Tag` header, checked live. No
custom domain: `thresholdmath.lailarallc.com` does not resolve. Evidence:
`tests/browser/design-gate.e2e.mjs` (14 checks, pass locally and in CI); screenshots and timings in
the CI artifact `design-gate`.

| Item | Result | Evidence |
|---|---|---|
| R18 cold read, nav visible | **pass** | A fresh agent given only first-screen screenshots (1440x900, 375x812, nav in frame) named $396,508.76, 6 of 20 within reach, and Tier 2 retroactive, Tier 3 retroactive, Tier 4 incremental, from the phone shot alone too. It also said the first screen never says what the tool does: that is the `[MAX: intro]` slot. |
| R19 targets at least 44px at 375 | **pass** | Every button, range, typed field, select and jump link |
| R19 verdict visible while dragging | **pass** | Sticky one-line verdict, 53px at 375x812 (budget 56px) |
| R20 no sideways scroll at 375 and 1440 | **pass** | Document and every element; also on the live preview |
| R20 tables stack at 640 | **pass** | Labelled blocks; sort still works |
| R21 drag under 100ms at 4x CPU throttle | **pass** | 40 scripted updates across Tier 2 at 375x812. Local worst of last three runs: 72, 51, 51ms. CI: worst 34ms, no long task. |
| R21 one real-phone reading | **pass** | Owner on a real phone, 2026-12-12, preview at 3744c69 (`?v=1&p=a`): "it works". Phone model not recorded. |
| R22 guardrail | **pass** | Galewick and distributors invented; no real HVAC brand or distributor named in source |
| R11 honest both ways | **pass** | View 5 states what the published rules get right (Tier 4 incremental: crossing $327,600 adds $0.01) and what they cost ($887.25 at $50,700; $2,457.01 at $163,800), from the engine |
| Accessibility | **pass** | Chromium accessibility tree: every focusable element named; chart titled; one h1. axe not added (new dependency). |
| Parity on screen | **pass** | $396,508.76, "Same as the published rules"; live preview equals the engine on a modified design |
| URL state | **pass** | Reopen gives byte-identical text; Reset clears the query; unreadable query loads published rules and says so |

Owner placeholders still on the page: `[MAX: intro]`, `[MAX: verdict sentence]`,
`[MAX: practitioner note]`. `npm run test:launch` fails until they and noindex are gone.

## Launch check: PASS, 2026-12-12

Live at **https://thresholdmath.lailarallc.com** (main @ 9baccdb, run attached the domain and
created the CNAME). Checked live: HTTP 200, no `X-Robots-Tag`, no robots meta, canonical on the
domain, no `[MAX:` text, $396,508.76 on load, controls recalculate and write the URL, no sideways
scroll at 375 or 1440. CI drag at 4x throttle: worst 34ms.

**Finding for the owner (zone-wide, not this repo):** the lailarallc.com zone injects Cloudflare's
bot-detection inline script (`__CF$cv$params`) into proxied pages. The page CSP blocks it, so the
console shows one CSP error on the custom domain (not on thresholdmath.pages.dev). UTM Check shows
the same. Visitors are unaffected. Clearing it means turning off the zone's JavaScript detections
or loosening every fleet CSP; left as is.


## Max's sign-off: SIGNED, 2026-12-16

Max signed off on the live page (https://thresholdmath.lailarallc.com, main @ a1aa78f) on
2026-12-16. Recorded at the owner's instruction (step 14).
