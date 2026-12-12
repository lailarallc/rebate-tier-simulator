---
date: 2026-12-12
topic: tier-math-simulator
---

# Tier Math (working name): rebate program design simulator

## Summary

A static, client-side page where a program owner changes the Galewick distributor volume rebate
(thresholds, rates, per-tier retroactive or incremental method, growth bonus, reset period) and
sees, as they drag, what the program pays, who gets it, and who sits just under a cliff. The
published Galewick rulebook is the default design and must reproduce the published earned figure
to the cent.

---

## Problem Frame

Tier thresholds and rates get set once, in a planning meeting, from last year's totals. Nobody puts
actual member volumes under the proposed thresholds. Programs ship with cliffs that several members
sit just under, a top tier nobody reaches, and retroactive rates that make the last dollars of
volume very expensive. The program owner, before the program year starts, has no cheap way to see
this.

The rebate lane already has two readers on the same data: the auditor (Payout Math: was the check
right?) and the CFO (Reserve Math: was the liability right?). The program owner is the missing
third reader, and the Galewick universe (20 distributors, four quarters of 2025, published rules)
can carry them without new data.

Grounding facts verified in the sibling repos on 2026-12-12:

- Galewick's published tiers are mixed, not uniform: Tiers 2 and 3 are retroactive, Tier 4 is
  incremental above its threshold (Tier 3 rate on the first $327,600, 5.25% above). Payout Math's
  defect class 13 exists because of this mix.
- The tier is recalculated every quarter (rule B4.2). The engine's rule functions take a volume and
  do not know the period.
- Published earned for the distributor volume rebate, full year 2025: $396,508.76
  (39,650,876 cents). Reserve Math publishes it directly (year-end to-date, 20 agreements). Payout
  Math publishes paid $401,971.21 with over $9,666.94 and under $4,204.49 for the same family,
  which nets to the same earned figure.
- All 20 distributors have 2024 baselines for all four quarters. None enrolled in 2025.

---

## Assumptions

*This requirements doc was authored without synchronous user confirmation (owner instruction:
decide doctrine-derivable forks, log them, bring only owner-class questions). The items below are
agent inferences that downstream review must scrutinize.*

- The parity anchor is **earned**, not paid. "Payout Math's full-year payout" in the brief is read
  as Payout Math's earned for the tier family (paid minus over plus under), because the simulator
  computes what rules pay, and paid includes planted defects no design control can reproduce.
- The brief's single "retroactive vs incremental toggle" becomes a **per-tier method control**
  (Tiers 2, 3, 4), because Table B2 publishes a method per tier and the published design is mixed.
  A single toggle could not represent the published design.
- "Member" means distributor. Counts on the verdict are stated over distributor-quarters where the
  rule is quarterly, and the copy says which.
- Thresholds must stay strictly ascending and rates non-decreasing by tier. (Revised at planning:
  with a descending rate, switching a tier to incremental can raise a payout, which breaks the
  brief's frozen invariant.) Honest-both-ways is carried by designs that cost more, reach fewer,
  or leave more members under a cliff, not by incoherent rate orders.
- The page is styled with the house design system and stack used by Reserve Math; it is a sibling,
  not a new visual identity.

---

## Actors

- A1. Program owner: sets next year's tiers; the reader the page is written for.
- A2. Colleague who receives a shared link: opens a specific design cold.
- A3. Max (auditor of the build): runs the design gate and the launch audit.

---

## Key Flows

- F1. Explore a design
  - **Trigger:** A1 opens the page.
  - **Actors:** A1
  - **Steps:** Published design loads; verdict shows payout, near-cliff count, top-tier reach, and
    "+$0 vs published". A1 drags a threshold; the verdict, member table and cliff map update on
    the same frame. A1 flips Tier 2 to incremental and sees the delta go negative.
  - **Outcome:** A1 knows what the change costs and who it moves.
  - **Covered by:** R1-R9, R12
- F2. Share and reopen
  - **Trigger:** A1 presses Copy link.
  - **Actors:** A1, A2
  - **Steps:** URL carries the full design; A2 opens it and sees the identical page state. An
    invalid or tampered URL falls back to the published design with a visible note.
  - **Outcome:** Same URL, byte-identical output.
  - **Covered by:** R13, R14
- F3. Return to the published rules
  - **Trigger:** A1 presses Reset to published rules.
  - **Outcome:** Every control returns to its tick mark; the parity figure shows.
  - **Covered by:** R5, R16

---

## Requirements

**Design controls (each maps to a published rule)**
- R1. Tier thresholds for Tiers 2, 3, 4 (rule B4, Table B2), strictly ascending; a control cannot
  pass its neighbour.
- R2. Tier rates for Tiers 2, 3, 4 (Table B2).
- R3. Method per tier, retroactive or incremental (Table B2 "How the rate applies"). Incremental at
  tier k means: what the design pays at the tier k threshold, plus the tier k rate on volume above
  it. This definition reproduces the published Tier 4 exactly.
- R4. Growth bonus rate and hurdle (rule B5).
- R5. Every control shows the published value as a tick mark; one button resets all controls.
- R6. Reset period: quarterly (published, B4.2) or annual. Owner-class scope question; see
  Outstanding Questions. If kept, annual mode compares annual volume to annual thresholds and the
  growth hurdle to the summed 2024 baseline.

**Views**
- R7. Verdict line, updating live: total payout across 20 distributors, how many are within reach of
  a threshold, how many reach the top tier, and the dollar delta against the published design.
- R8. Member table: per distributor, volume, tier and payout under published and current design,
  delta; sortable by delta; stacks into labeled blocks at 640px and below.
- R9. Cliff map: member volumes on a horizontal axis, thresholds as vertical lines, members within
  reach marked; the marks move as a threshold moves. Quarter is selectable under the quarterly
  reset.
- R10. Method and limits: what the engine is and how parity was proven; that volumes are static
  (the tool shows what a design pays against the volume Galewick had, not what volume a design
  would produce); what it cannot do (behaviour, eligibility, new members); anchors with sources;
  a `[MAX: practitioner note]` placeholder.
- R11. The published design is described with at least one thing it gets right.
- R12. Visitor-facing copy has no em or en dashes; nothing sells or shows a price.

**State and determinism**
- R13. The whole design is encoded in the URL; a Copy link button; no storage, no accounts.
- R14. The same URL state produces byte-identical output; an unparseable URL loads the published
  design and says so.

**Correctness gates (readiness gate, before any UI)**
- R15. "Within reach of a threshold" has one frozen definition, logged before any view exists and
  before any near-cliff count is computed: a quarter's qualifying volume is at least 90% of a
  threshold and below it (10% of the threshold, brief Q3). Not tuned after.
- R16. Browser engine parity: on the published design the browser engine reproduces earned to the
  cent per distributor-quarter and in total ($396,508.76).
- R17. Invariants frozen in `docs/RULES.md` and tested: raising any rate never lowers total payout;
  under all-retroactive tiers, raising a threshold never raises total payout; switching any tier
  from retroactive to incremental never raises any member's payout; reset reproduces parity; same
  URL, byte-identical output.

**Design gate (before the case study)**
- R18. Cold read: a fresh agent names the payout, the near-cliff count and whether the design is
  retroactive within 30 seconds.
- R19. 375px thumb use: controls at least 44px; verdict visible or one tap away while dragging.
- R20. No sideways scroll at 375 or 1440; tables stack at 640 and below.
- R21. A drag updates every view in under 100ms on a mid-range phone, measured.
- R22. Guardrail: no real client, employer, or real program's rate or structure.

---

## Acceptance Examples

- AE1. **Covers R3, R16.** Given the published design, a Tier 4 quarter of $400,000 pays
  3.25% x $327,600 + 5.25% x $72,400, each rounded down to the cent as the engine does.
- AE2. **Covers R3, R17.** Given all tiers retroactive, when Tier 2 flips to incremental, no
  distributor's payout rises and Tier 2 members' payouts fall.
- AE3. **Covers R15.** Given a $50,700 threshold, a quarter at $45,630 is within reach; $45,629.99
  is not; $50,700 is at the tier, not within reach.
- AE4. **Covers R1.** When the Tier 2 threshold is dragged up to the Tier 3 threshold, it stops one
  step below it.
- AE5. **Covers R14.** Given a URL with a rate of "abc", the published design loads with a note.

---

## Success Criteria

- A program owner, cold, can state in 30 seconds what the published design pays, how many
  members sit under a cliff, and how much a change they made costs.
- A change can make the program visibly worse as easily as better.
- The planner does not have to invent a control, a count definition, or the parity anchor.

---

## Scope Boundaries

- Behavioural response of volume to design (named on the page as the main limit).
- Eligibility rules, the contractor install bonus, member count, and volumes are not changeable
  (v2 candidates).
- No storage, accounts, export, or comparison of saved designs.
- No new data: no 2026 volumes, no synthetic members.

---

## Key Decisions

- Default design is the published Galewick rulebook at a pinned Payout Math commit; it is the
  ground truth and the parity target.
- Freeze the near-cliff definition (R15) before computing any count against it (pre-registration).

---

## Dependencies / Assumptions

- Vendored Payout Math data and rule functions (hash-checked) and Reserve Math's published
  `build/earned.json` per-distributor figures as the parity table.

---

## Outstanding Questions

### Resolve Before Planning

- [Affects R6][Owner: scope cut] Keep the reset toggle in v1? The rule functions are
  period-agnostic, so annual mode is aggregation, not engine surgery; but annual thresholds and an
  annual growth baseline have no published value and no parity anchor. Planning proceeds with the
  toggle kept behind a single unit that can be dropped without touching the rest.
- [Affects all copy][Owner: name] Tool name. Working name Tier Math.

### Deferred to Planning

- [Affects R16][Technical] JS port with the Python engine as CI oracle, or Pyodide.
- [Affects R21][Technical] How to measure drag latency on a mid-range phone.
- [Affects R10][Needs research] Two or three public sources on tiered rebate design for framing.
