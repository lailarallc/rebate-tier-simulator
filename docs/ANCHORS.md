# Anchors (pinned 2026-12-12, before any engine code)

Every figure the engine must reproduce, and every outside source the page cites, with its pin.
A1-A3 are ground truth: if a parity test fails, the engine changes, never these. A4-A6 are framing
for view 5 only; no rate, threshold or structure is taken from them.

Vendored files are hash-checked against `vendor/*/MANIFEST.json` by `tests/test_vendor.py` and
`tests/vendor.test.mjs`.

## A1. Galewick program rulebook (the default design)

- **Source:** `lailarallc/rebate-payout-validator` @ `557ac5c4bdab60b9918cbbcb2746a8a6a210b085`
  (origin/main, fetched 2026-12-12), vendored to `vendor/payout-math/`.
- **Files:** `rules/galewick-program-rules.md` (v1.1), `rules/parameters.json`, the rule
  arithmetic in `scripts/generate_universe.py` (`tier_for`, `rate_bp`, `rebate_cents`,
  `correct_rebate`, `growth_cents`), the data CSVs and `build/results.json`. `planted.csv` is not
  vendored.
- **Published design (Table B2, B5):** Tier 2 at $50,700, 1.75%, retroactive; Tier 3 at
  $163,800, 3.25%, retroactive; Tier 4 at $327,600, 3.25% on the first $327,600 plus 5.25% above,
  incremental. Growth bonus 0.75% when the quarter's volume is at least 113% of the same quarter of
  2024. Tiers reset every quarter (B4.2). Each B4 and B5 amount rounded down to the cent (B6.3).
- **Cross-check:** all 13 vendored files are byte-identical to Reserve Math's vendored set at its
  pin `75d6315` (hashes compared 2026-12-12).
- **Used by:** default design, engine, oracle, parity tests.

## A2. Payout Math: tier-family earned

- **Source:** vendored `build/results.json`, `families.tier`, @ `557ac5c`.
- **Figures:** paid 40,197,121 cents; over 966,694; under 420,449. Earned = paid − over + under =
  **39,650,876 cents ($396,508.76)**.
- **Used by:** parity total.

## A3. Reserve Math: year-end distributor volume rebate earned

- **Source:** `lailarallc/rebate-accrual-audit` @ `751073dacc7dc5a98533052c639101696302fab4`
  (origin/main, fetched 2026-12-12), `build/earned.json`, vendored to `vendor/reserve-math/`.
  Record as of 2026-02-27.
- **Figures:** `programs.volume_rebate.to_date_cents["4"]` = **39,650,876 cents**; the 20
  `volume_rebate` rows carry `in_quarter_cents` for each of the 80 distributor-quarters, summing
  to the same total.
- **Agreement:** A2 and A3 agree to the cent (checked 2026-12-12).
- **Used by:** parity per distributor-quarter and in total.

## A4. Threshold discontinuity in all-units (retroactive) discounts

- **Source:** Daniel P. O'Brien, "All-units Discounts and Double Moral Hazard", FTC Bureau of
  Economics Working Paper 316, July 2014 (published in the Journal of Economic Theory).
  https://www.ftc.gov/reports/all-units-discounts-double-moral-hazard. Read 2026-12-12.
- **Tier:** independent (government economist; peer-reviewed journal).
- **Quote:** "the tariff is discontinuous and exhibits a negative marginal price at the threshold"
- **Used by:** view 5 framing of the cliff. No rate or threshold taken.

## A5. Incremental vs all-unit discount schedules

- **Source:** Rachel Chen and Lawrence Robinson, "Optimal multiple-breakpoint quantity discount
  schedules for customers with heterogeneous demands: all-unit or incremental?", IIE Transactions
  44(3), 2012, pp. 199-214.
  https://ideas.repec.org/a/taf/uiiexx/v44y2012i3p199-214.html. Abstract read 2026-12-12 (full
  text paywalled).
- **Tier:** academic, peer-reviewed.
- **Quote:** "the supplier is at least as well off under the optimal incremental discount schedule"
- **Caveat:** the abstract also says the advantage shrinks as breakpoints multiply. Stated as
  framing, not as a recommendation.
- **Used by:** view 5 framing of retroactive vs incremental. No rate or threshold taken.

## A6. Growth rebates measured against a baseline

- **Source:** Amanda Groves (Enable), "Volume Incentive Rebate Management and Examples",
  26 July 2024. https://www.enable.com/blog/volume-incentive-rebate-examples. Read 2026-12-12.
- **Tier:** vendor (sells rebate software); practitioner framing only.
- **Quote:** "has grown by a certain volume, value or percentage above a specified baseline"
- **Not supported by this page:** the claim that volume rebates mostly pay for business the
  customer would buy anyway. Do not cite A6 for it.
- **Used by:** nothing on the page. Owner removed the vendor citation 2026-12-12 (D18); the
  growth sentence in view 5 now stands without a source. Kept here as the record of what was read.
