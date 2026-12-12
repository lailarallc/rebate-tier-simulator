# RULES (frozen 2026-12-12, before any engine code and before any volume file exists)

Every definition the engine, the oracle and the views depend on. Changes only through the
amendments log at the bottom, dated, with the reason. Nothing here is tuned after seeing a result.
No near-cliff or top-tier count had been computed on Galewick data when this was written.

Units: money in integer cents; rates in integer **millionths** of the amount (1.75% = 17,500);
growth hurdle in integer percent (113). All division is floor division on integers.

## 1. Payout arithmetic

For one distributor-quarter with qualifying volume `v` (cents) under design `D`:

1. **Tier.** `T1 = 0`. The tier is the highest `k` in 1..4 with `v >= T_k` (rule B4.1: equal to or
   greater than). Tier 1 pays 0.
2. **Rule of tier k, `P_k(x)`** (what tier k's own rate and method pay at volume `x`):
   - `P_1(x) = 0`.
   - Retroactive: `P_k(x) = floor(x * r_k / 1,000,000)`.
   - Incremental: `P_k(x) = P_{k-1}(T_k) + floor((x - T_k) * r_k / 1,000,000)`, where
     `P_{k-1}(T_k)` uses tier k-1's own method. Each term floors on its own.
3. **Tier amount** = `P_tier(v)`.
4. **Growth amount** (B5): if the distributor-quarter has a 2024 baseline `b > 0` and
   `v * 100 >= b * hurdle`, then `floor(v * g / 1,000,000)`; otherwise 0.
5. **Payout** = tier amount + growth amount (B6.1, each rounded down separately, B6.3).
6. **Eligibility** (B1): a distributor-quarter not enrolled for the full quarter pays 0 and is left
   out of every count. (All 20 Galewick distributors were enrolled before 2025.)

On the published design this reproduces `correct_rebate` and `growth_cents` in the vendored engine;
with every tier incremental it reproduces `rebate_cents(..., "incremental")`.

Rates are parsed from decimal strings into integer millionths. Never round a binary float.

## 2. Constraints on a design

- Thresholds strictly ascending: `0 < T2 < T3 < T4`, each a multiple of the threshold step.
- Rates non-decreasing: `0 <= r2 <= r3 <= r4`. (DECISIONS D6: with a descending rate, switching a
  tier to incremental can raise a payout and break invariant 3.)
- A design breaking a constraint is rejected, never computed. Controls clamp instead of breaking
  one: a dragged value stops one step short of its neighbour (thresholds), or at its neighbour
  (rates).

## 3. Controls, bounds and steps

| Control | Published | Min | Max | Step |
|---|---|---|---|---|
| Tier 2, 3, 4 threshold (quarterly) | $50,700 / $163,800 / $327,600 | $100 | $700,000 | $100 |
| Tier 2, 3, 4 rate | 1.75% / 3.25% / 5.25% | 0.00% | 10.00% | 0.05% |
| Tier 2, 3, 4 method | retroactive / retroactive / incremental | | | retroactive or incremental |
| Growth bonus rate | 0.75% | 0.00% | 3.00% | 0.05% |
| Growth hurdle | 113% | 100% | 150% | 1 point |
| Reset period | quarterly | | | quarterly or annual (U10) |

Bounds come from the rulebook's structure: about twice the published Tier 4 threshold, rates to
about twice the published top rate, a hurdle from flat to +50%. Every published value sits on a
step.

**Control behaviour (for U7).** Each numeric control is a range input with minus and plus stepper
buttons and a typed number field. A typed value off the step rounds to the nearest step; a value
outside a bound or past a neighbour clamps and shows one line saying why (for example "Kept below
the Tier 3 threshold."). Focus order: Tier 2 threshold, rate, method; Tier 3 likewise; Tier 4
likewise; growth rate; hurdle; reset period; Reset; Copy link. `aria-valuetext` reads dollars
("$50,700") or percent ("1.75%"). Each control shows its published value as a tick mark. Hit areas
at least 44px.

## 4. Within reach of a threshold (frozen, brief Q3)

- A distributor-quarter is **within reach** of threshold `T_k` (k = 2, 3, 4) when
  `v * 10 >= T_k * 9` and `v < T_k`: at least 90% of the threshold and below it.
- **Verdict count:** the number of distributors with at least one enrolled quarter within reach of
  any threshold. The copy says "distributors", and that a quarter counts.
- **Cliff map:** marks each distributor-quarter within reach in the selected quarter.
- Annual mode: the same test on annual volume against annual thresholds.

## 5. Top tier reached

- **Verdict count:** the number of distributors with at least one enrolled quarter at Tier 4.
- Annual mode: distributors whose annual volume reaches annual Tier 4.

## 6. Verdict totals

- **Total payout:** the sum of payouts over every enrolled distributor-quarter, all of 2025.
- **Delta:** total payout under the current design minus total under the published design, signed.

## 7. Invariants (verbatim from the brief, with the scope each needs)

1. Raising any rate (a tier rate or the growth rate) never lowers total payout.
2. Under retroactive tiers (every tier retroactive), raising a threshold never raises total
   payout. Scoped to all-retroactive designs: under mixed methods, per-term flooring can move the
   total by a cent.
3. Switching any tier from retroactive to incremental never raises any member's payout. Holds
   because rates are non-decreasing (section 2).
4. Resetting to published rules reproduces the parity figures exactly (ANCHORS A2, A3).
5. The same URL state produces byte-identical output.

## 8. Annual reset (conditional; built only in U10, if kept)

- Annual volume = the sum of the four quarters' qualifying volume; payout is section 1 applied
  once to the annual volume.
- Annual thresholds default to 4x the quarterly published values ($202,800 / $655,200 /
  $1,310,400); bounds $100 to $2,800,000, step $100. Rates, methods and growth rate are the same
  controls.
- Annual growth baseline = the sum of the four 2024 quarterly baselines; if any quarter's
  baseline is missing or zero, no annual growth bonus (mirrors B5.2).
- Eligibility: enrolled for all four quarters.
- The page states that annual mode has no published figure to check against.

## 9. Layout and verdict states (added by amendment 1, before any view code)

**View order, one scroll:** header (frame) / intro / view 1 verdict / jump links to views 3, 4, 5 /
view 2 design panel / view 3 member table / view 4 cliff map / view 5 method and limits / footer.

- At 960px and wider: views 2 and 3-4 sit side by side. The design panel is the left column
  (360px), sticky, scrolling on its own if taller than the window. Views 3 and 4 fill the right
  column. View 5 spans both.
- Below 960px: one column in the order above.
- **Sticky verdict bar:** once the full verdict has scrolled out of view, a one-line verdict
  (payout, signed change, within-reach count, Tier 4 count) sticks to the top of the window. At
  375x812 it is at most 56px tall (two lines). It is hidden while the full verdict is on screen.
- Tables stack into labelled blocks at 640px and below. Nothing scrolls sideways at 375 or 1440.

**Verdict figures:** total payout for 2025; change against the published rules, signed; within
reach (section 4) as "N of 20 distributors"; Tier 4 reached (section 5) as "N of 20
distributors"; the method of each tier in words. The verdict sentence is the owner's
(`[MAX: verdict sentence]` until supplied).

**Verdict states**, each with its own wording in `src/lib/copy.js`, pre-registered in
`tests/copy.test.mjs`:

| State | When | Change line |
|---|---|---|
| published | change is 0 | "Same as the published rules" |
| pays more | change > 0 | "+$X more than the published rules" |
| pays less | change < 0 | "$X less than the published rules" |
| zero within reach | count 0 | "No distributor is within reach of a threshold" |
| zero at Tier 4 | count 0 | "No distributor reaches Tier 4" |

A design that differs from the published one in any control but pays the same total still shows
"Same as the published rules" for the change, and the method line shows what differs.

Money formats: verdict and table show dollars and cents ("$396,508.76"); the chart axis is
compact ("$350K"). Negative amounts use a hyphen-minus, never a dash character.

## Amendments

1. 2026-12-12: added section 9 (layout and verdict states), which U7 requires before any view
   code. No earlier section changed.
2. 2026-12-12, before U10 code: how section 8 is shown and stored. No figure or rule changed.
   - Switching to annual multiplies each threshold by four; switching back divides by four and
     rounds down to the $100 step, keeping thresholds apart and inside the quarterly bound. One
     line says which happened.
   - In annual mode each threshold's tick marks the annual default (4x published), labelled
     "Annual default", since no published annual threshold exists.
   - The verdict says "Annual reset has no published figure to check against. Galewick resets
     every quarter." The change line still compares with the published (quarterly) design.
   - The Tier 4 count is labelled "Reach Tier 4 on the year"; the quarter pickers in the table
     and the cliff map are hidden; the table shows each distributor's published tiers by quarter
     beside its one annual tier.
   - URL: `p=a`; thresholds are then written only where they differ from the annual defaults.
