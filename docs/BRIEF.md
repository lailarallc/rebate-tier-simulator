# Brief: Tier Math (working name)

Lane: Rebate & incentive payouts
Siblings: Payout Math (was the check right?), Reserve Math (was the liability right?). Tier Math asks: is the program design right?
Pattern: interactive simulator, the rebate lane's Downsize Simulator
Proposed repo: lailarallc/rebate-tier-simulator (private; flip public at launch via /publish; repo name is permanent and is not the tool name)
Author: Max, 2026-12-12. Status: draft for /new-project, /ce:brainstorm, /ce:plan, ce-doc-review.

This brief is a process input, not a spec. The Code session clarifies, plans, and decides doctrine-derivable forks itself. Money, names, scope cuts, publishing, and credentials go to the owner.

Standing rulings: nothing on this tool sells anything or shows a price. The practitioner anchor for this lane is real; Shawn has designed and run tiered programs, so the judgment calls about what program owners actually get wrong are first-hand and may be stated as such, without naming any employer or client. Nothing mirrors Incentive Insights or any real client. No em or en dashes in visitor-facing text. Tables stack at 640px and below; nothing scrolls sideways.

---

## 1. Business question

Tier thresholds and rates get set once, in a planning meeting, by people looking at last year's totals. Nobody puts the actual member volumes under the proposed thresholds and watches what happens. So the program ships with a cliff three members sit just under, a top tier nobody can reach, and a retroactive rate that doubles the cost of the last $10,000 of volume.

The question Tier Math answers:

> Drag the thresholds and rates. Watch what the program pays, who gets it, and who sits within reach of a cliff.

Same rulebook, same 20 distributors, same volumes as Payout Math and Reserve Math. Different reader: the program owner, before the program year starts.

## 2. Fit

- Third tool on Galewick. The universe is now carrying its weight: one data set, three readers (auditor, CFO, program owner).
- Interactive, client-side. Volumes and rules load as static JSON; the calculation runs in the browser as the user drags. No backend.
- Deterministic and static. Volumes do not respond to the design. That is the tool's biggest limit and it is stated on the page, not hidden: Tier Math shows what a design pays against the volume you have, not what volume a design would produce. A behavioural model is out of scope and is named as such.
- Honest both ways: the default design (Galewick's published rulebook) is shown as a design with real strengths, and the simulator must be able to show a user's change making the program worse as readily as better.

## 3. What the user can change

Scope the controls to what the Galewick rulebook already has, so every control maps to a published rule:

1. Tier thresholds (volume breakpoints) for the distributor volume rebate.
2. Tier rates.
3. Retroactive vs incremental: whether the tier rate applies to all volume or only the band above the threshold. (Reserve Math showed this is the single costliest misunderstanding; Tier Math lets the user see it as a toggle.)
4. Growth bonus rate and hurdle.
5. Tier reset period (quarterly, as published, or annual).

Not changeable in v1: eligibility rules, the install bonus, member count, volumes. Logged as v2 candidates.

## 4. External anchors (pin with sources BEFORE building)

- Galewick's published rulebook (the pinned commit of rebate-payout-validator). This is the default design and the ground truth.
- Payout Math's full-year payout and Reserve Math's year-end earned figure, both published. The browser engine must reproduce them to the cent on the default design.
- Two or three public sources on tiered rebate design: threshold effects, retroactive vs incremental ("cliff" vs "marginal") structures, and growth-hurdle design. Industry or academic, pinned with URLs and read dates. Used for framing in view 5 only; no rate or threshold is taken from them.

## 5. Views, each with a 30-second verdict

1. The verdict. One line that updates as the user drags: "This design pays $X across 20 distributors. Y sit within Z% of a threshold. The top tier is reached by N." Under it, the delta against the published design: "+$A vs Galewick's current rules."
2. The design panel. Sliders or steppers for thresholds and rates, the retro/incremental toggle, the growth bonus controls, the reset toggle, and a "Reset to published rules" button. Each control shows the published value as a tick mark so the user always sees where they started.
3. The member table. Every distributor: volume, tier under the published design, tier under the current design, payout under each, delta. Sortable by delta. Stacks on phones.
4. The cliff map. Member volumes along a horizontal axis with thresholds as vertical lines. Members within reach of a threshold are marked. Dragging a threshold moves the line and the marks. This is the view that makes the point.
5. Method and limits. What the engine is (the same engine as Payout Math and Reserve Math, ported and proven), what the tool cannot do (predict behaviour, model eligibility changes, add members), the anchors, and the practitioner note in Shawn's voice on what program owners usually get wrong.

Shareable state: the current design encoded in the URL, so a user can send a link to a colleague. Copy button. No storage, no accounts.

## 6. Gates, pre-registered

Readiness gate (before any UI):
- ANCHORS.md pinned.
- Browser engine parity: on the published design, the JS engine reproduces Payout Math's full-year payout and Reserve Math's year-end earned figure to the cent, per distributor and in total. This is the one test that proves it is the same engine and not a reimplementation that drifts.
- Invariant tests, frozen in docs/RULES.md:
  - Raising any rate never lowers total payout.
  - Under retroactive tiers, raising a threshold never raises total payout.
  - Switching retroactive to incremental never raises any member's payout.
  - Resetting to published rules reproduces the parity figures exactly.
  - The same URL state produces byte-identical output.
- "Within reach of a threshold" has one frozen definition (a percentage of the threshold, chosen and logged before the UI exists) and a test.

Design gate (before the case study):
- Cold read of the verdict by a fresh agent, nav visible, with the published design loaded: it must name the payout, the number of members near a cliff, and whether the design is retroactive, in 30 seconds.
- Dragging on a 375px screen works with a thumb: controls 44px or larger, and the verdict stays visible or one tap away while dragging.
- No sideways scroll anywhere at 375 or 1440; tables stack at 640 and below.
- Honest-both-ways: view 5 states the static-volume limit in plain words, and the default design is described with at least one thing it gets right.
- Guardrail: no real client, no employer, no rate or structure lifted from a real program.
- Performance: a drag updates all views in under 100ms on a mid-range phone, measured.

Launch pattern after the design gate: tool live on preview with noindex -> Max audits -> domain and noindex flip -> case study at lailarallc.com/work/<name> (Max's copy) -> grid card on /work beside Reserve Math -> /publish -> profile README row.

## 7. Reuse inventory

| Reuse | From | How |
|---|---|---|
| Galewick universe, rulebook, volumes | rebate-payout-validator at a pinned commit | Vendor, hash-checked; never edit the source |
| Parity figures | Payout Math and Reserve Math published outputs | Pinned in tests |
| Python engine as the reference | rebate-payout-validator | Port to JS; the Python engine is the oracle in CI |
| Interactive simulator pattern | Downsize Simulator (Lift Math sibling) | Pattern for controls, URL state, verdict-first layout; not code |
| Design system, stacked tables, dash test, no-sideways-scroll test | Reserve Math, UTM Check | As-is |
| Static deploy, org workflow, domain step, noindex preview | Reserve Math, UTM Check | As-is |
| Case study template, grid card, README row | lailara-website, profile repo | As-is |

## 8. Open questions (owner decides where marked)

1. Name (owner). Tier Math is the candidate to beat; it pairs with Payout Math and Reserve Math. Alternatives: Threshold Math, Cliff Math. Screen before it appears on a page. Domain follows: tiermath.lailarallc.com.
2. Scope cut (owner): the tier reset toggle (quarterly vs annual). Keep if the engine already parameterises it; drop to v2 if it needs engine surgery.
3. "Within reach" percentage: session picks, logs, freezes. Suggest 10% of the threshold as the starting point to test, not to tune after seeing results.
4. Practitioner note in view 5: Max drafts it from Shawn's words; leave a [MAX: practitioner note] placeholder. Shawn supplies the two or three things program owners get wrong, in his own words, before Max writes it.
5. Engine port: JS port with the Python engine as CI oracle (recommended), or run the Python engine in the browser via Pyodide (slower to load, no port). Session decides and logs.

## 9. Estimate

About 1 week of Code sessions.

| Step | Time |
|---|---|
| /new-project, /ce:brainstorm, /ce:plan, doc review, anchors pinned, RULES frozen | half a day |
| Engine port, parity and invariant tests (readiness gate) | 1.5 days |
| Five views, URL state, performance check | 2 days |
| Design gate, Max audit, domain, case study, card, /publish, README row | 1 day |

First number on screen: view 1 with the published design, end of day 2.
