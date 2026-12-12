---
title: "feat: Tier Math rebate program design simulator"
type: feat
status: active
date: 2026-12-12
origin: docs/brainstorms/2026-12-12-tier-math-requirements.md
---

# feat: Tier Math rebate program design simulator

## Summary

Build a SvelteKit static page whose JS engine recomputes the Galewick distributor volume rebate
live as the user changes the design. Order of work: pin anchors and vendor the data first, then
freeze the rules. Next, port the engine against a Python oracle until it matches the published
earned figure to the cent, and build the URL state codec as the last readiness-gate unit. Only
after that come the app shell, the views and the design gate. Launch steps are owner-gated
follow-ups.

---

## Problem Frame

Program owners set tier thresholds without putting real member volumes under them; the rebate lane
has the auditor's and CFO's tools on the Galewick universe but not the program owner's (see
origin: docs/brainstorms/2026-12-12-tier-math-requirements.md). This plan adds the first fleet tool
that computes in the browser on user input, so the engine's identity with Payout Math is the core
risk.

---

## Assumptions

*This plan was authored without synchronous user confirmation (owner rule: decide
doctrine-derivable forks, log them in DECISIONS.md, bring only owner-class questions). Review
these before implementation proceeds.*

- The parity anchor is earned, not paid: $396,508.76 (39,650,876 cents), published directly by
  Reserve Math and equal to Payout Math's paid minus over plus under for the tier family (origin
  Assumptions).
- Per-tier method control (Tiers 2, 3, 4) replaces the brief's single toggle (origin R3).
- **Revised at planning (origin updated to match):** rates are constrained non-decreasing by tier, like thresholds are
  constrained ascending. With a descending rate, switching a tier to incremental can raise a
  payout, which would break the brief's frozen invariant. A higher tier that pays less is not a
  design a program owner would publish.
- **Changed from origin:** the verdict counts distributors with any quarter within reach, not
  distributor-quarters, and the copy says so. The per-quarter count shows on the cliff map.
- The app lives at the repo root like UTM Check (the client-side compute sibling), with the
  Python oracle in `scripts/` and Python tests beside the JS tests.
- "Mid-range phone" is measured as headless Chromium at 375x812 with 4x CPU throttling, plus one
  manual reading on a real phone recorded in the design gate. CI cannot hold a phone.
- Pin Payout Math at origin/main `557ac5c`. The vendored files are byte-identical to Reserve
  Math's pin `75d6315`, which was verified with `git diff --stat` on 2026-12-12. Pin Reserve Math
  at origin/main `751073d` for its published `build/earned.json`.
- Annual reset (if the owner keeps it): annual thresholds default to 4x the quarterly ones, and
  the growth hurdle is tested against the sum of the four 2024 baselines. There is no published
  value or parity anchor for annual mode; the page says so.

---

## Requirements

Carried from origin, unchanged in intent:

- R1-R6. Design controls: thresholds, rates, per-tier method, growth rate and hurdle, published
  tick marks with reset, reset period (owner question).
- R7-R12. Views: verdict, member table, cliff map, method and limits, honest-both-ways, copy rules
  (no em/en dashes, nothing sells or shows a price).
- R13-R14. URL state, byte-identical output, safe fallback.
- R15-R17. Readiness gate: frozen within-reach definition, cent parity, frozen invariants.
- R18-R22. Design gate: cold read, 375px thumb use, no sideways scroll, under 100ms drag, guardrail.

**Origin actors:** A1 program owner, A2 link recipient, A3 Max.
**Origin flows:** F1 explore a design, F2 share and reopen, F3 return to published rules.
**Origin acceptance examples:** AE1 (R3, R16), AE2 (R3, R17), AE3 (R15), AE4 (R1), AE5 (R14).

---

## Scope Boundaries

- Behavioural response of volume to design; eligibility rules; the install bonus; member count;
  volumes (origin Scope Boundaries).
- No storage, accounts, export, or saved-design comparison.
- No new data.

### Deferred to Follow-Up Work

- Launch sequence after the design gate: preview with noindex, Max audit, domain and noindex
  flip, case study at lailarallc.com/work/<name>, /work grid card, /publish, profile README row.
  Owner-gated (name, publishing). Includes the Pages deploy job, the domain job and
  `docs/name-screen.md`, added once the name is settled (Pages project names cannot be renamed).
- Practitioner note in view 5: Max drafts from Shawn's words; the page ships with a
  `[MAX: practitioner note]` placeholder, which must be gone before launch.

---

## Context & Research

### Relevant Code and Patterns

- Engine to port: `scripts/generate_universe.py` lines 655-710 in `lailarallc/rebate-payout-validator`
  (`tier_for`, `rate_bp`, `rebate_cents`, `correct_rebate`, `paid_rebate`, `growth_cents`).
  Integer cents times rate in millionths, floor division per term.
- Vendoring: `rebate-accrual-audit` `vendor/payout-math/MANIFEST.json` (`source_repo`,
  `source_commit`, `sha256`, `excluded`), `vendor/.gitattributes` `* -text`,
  `tests/test_engine.py::Vendored`.
- Qualifying volume and earned per distributor-quarter: `rebate-accrual-audit` `scripts/earned.py`.
- Client-side compute sibling: `utm-tracking-preflight`: `src/lib/engine/*.js`,
  `tests/*.test.mjs` on `node --test`, `tests/static.test.mjs` (dash, no-price, no-fetch greps),
  `tests/determinism.test.mjs`, `tests/browser/*.e2e.mjs` (375/1440 overflow loop, long-task
  observer, noindex check), `scripts/write-manifest.mjs`, `docs/RULES.md` (frozen, amendments log).
- Stacked tables: `rebate-accrual-audit` `web/src/lib/site.css` 640px block, `data-label` cells,
  explicit ARIA roles (commit 751073d).
- Anchors format: `rebate-accrual-audit` `docs/ANCHORS.md` (A-IDs, tier of source, read date,
  quote under 15 words, "Used by").
- Deploy: `.github/workflows/deploy.yml` in UTM Check (verify, build, deploy via
  `lailarallc/reusable-workflows/.github/workflows/pages-deploy.yml@v1`, domain job), SHA-pinned
  actions, runs on pull_request with deploy gated to main.
- No slider or URL-state code exists in the fleet on the house stack (the Downsize Simulator was
  never built); controls and URL codec are designed here.

### Institutional Learnings

- Python `//` floors toward negative infinity and `round()` is banker's rounding; JS defaults
  differ. Parse rates to integer millionths from decimal strings; never `Math.round` a float.
  Products stay near 3e12, under 2^53.
- Golden values must be hand-computed, not engine-produced; Payout Math's suite once stayed green
  with `>=` changed to `>` (Payout Math DECISIONS 2026-11-02). Add a mutation check.
- `vendor/** -text` in `.gitattributes`, or Windows line endings break the hashes.
- lailara-frame v1.5.1 or later; check font `usWeightClass` and @font-face weight ranges.
- Do not put `default-src`/`script-src` in `static/_headers` (blocks SvelteKit boot); pin the
  Chromium job to `ubuntu-24.04`; serve `build/` without cache for browser tests, not `vite
  preview`.
- UTM Check's static test forbids `history.replaceState`; Tier Math needs it for R13, so that one
  grep is relaxed to the URL module only.
- Noindex: robots meta plus `X-Robots-Tag`, guarded by a browser test, removed together at launch.
  Cloudflare Pages project names cannot be renamed: settle the tool name before the first deploy.
- Copy is pre-registered in a tests expectations file before the copy module; no `$<digit>` typed
  in source.
- Large tables: paint the verdict first; render heavy parts after (UTM Check FAILURES
  2026-12-11). Twenty rows is small, but the cliff map redraws on every drag.

### External References

- Two or three public sources on tiered rebate design (threshold effects, retroactive vs
  incremental, growth hurdles), found and pinned in U1. Framing only, view 5.

---

## Key Technical Decisions

- JS port with the Python engine as CI oracle, not Pyodide: drag latency under 100ms and fast first
  paint rule out a Python runtime download; parity tests make drift visible (brief Q5).
- Generalised method definition: at tier k, retroactive pays floor(rate_k x v); incremental pays
  P_{k-1}(threshold_k) + floor(rate_k x (v - threshold_k)), where P_{k-1}(x) is what tier k-1's
  own rule and method pay at volume x, and P_1 = 0. (Not "what the design pays at threshold_k":
  a volume at threshold_k is already in tier k, so that wording recurses.) This reproduces Python `correct_rebate` for the published mix and Python
  `rebate_cents(..., "incremental")` for all-incremental, and both are tested.
- The Python oracle gets a design-parameterised wrapper around the vendored functions, used only in
  tests to produce golden outputs for non-published designs. The vendored files are never edited.
- The page bundles one precomputed JSON of qualifying volume per distributor-quarter, 2024
  baselines and enrollment (`src/lib/data/volumes.json`, imported as a module, no runtime fetch),
  built by Python from the vendored data. No fetch means no load or failure state, the prerendered
  HTML carries the published verdict, and the static no-network test stays whole. This is the house static
  precompute for data; only the payout arithmetic runs live (logged as a departure from
  "no live compute").
- The near-cliff count is frozen in RULES.md before any code computes it. No one looks at the count
  on real data before the freeze.

---

## Open Questions

### Resolved During Planning

- Pin commits, parity anchor, method definition, rate constraint, perf proxy, repo layout: see
  Assumptions and Key Technical Decisions; logged in DECISIONS.md.

### Owner (blocks the named unit only)

- Tool name: blocks U6's Pages project name and all visitor copy in U7-U9 (placeholder until then).
- Reset toggle kept or cut to v2: decides whether U10 runs.

### Estimate

- The plan is larger than the brief's one-week estimate (brief section 9). Nothing is cut here:
  cutting scope is owner-class. If time runs short, U10 is the only unit no other depends on.

### Deferred to Implementation

- Control bounds and steps (frozen in U2 before any view).
- Exact URL encoding format (U5), held to a size and versioning rule.
- Cliff map rendering: SVG vs canvas, decided by the U9 latency measurement.

---

## Output Structure

    docs/ANCHORS.md  docs/RULES.md  docs/gates.md
    vendor/.gitattributes
    vendor/payout-math/{MANIFEST.json, data/*.csv, rules/*, scripts/generate_universe.py, scripts/validate.py, build/results.json}
    vendor/reserve-math/{MANIFEST.json, build/earned.json}
    scripts/build_volumes.py  scripts/oracle.py  scripts/write-manifest.mjs
    src/lib/data/volumes.json
    src/lib/engine/{design.js, payout.js}
    src/lib/copy.js
    src/lib/state/url.js
    src/lib/views/{Verdict,DesignPanel,MemberTable,CliffMap,Method}.svelte
    src/routes/{+layout.svelte, +layout.js, +page.svelte}
    tests/{test_oracle.py, engine.test.mjs, parity.test.mjs, invariants.test.mjs,
           url.test.mjs, determinism.test.mjs, static.test.mjs, vendor.test.mjs, copy.test.mjs}
    tests/golden/{hand-vectors.json, oracle-designs.json}
    tests/browser/design-gate.e2e.mjs
    .github/workflows/deploy.yml

---

## High-Level Technical Design

> *This illustrates the intended approach and is directional guidance for review, not
> implementation specification. The implementing agent should treat it as context, not code to
> reproduce.*

    vendored CSVs ──build_volumes.py──> src/lib/data/volumes.json ──bundled at build──> page
    vendored rule fns ──oracle.py──> tests/golden/oracle-designs.json ──┐
    vendored Reserve Math earned.json ─────────────────────────────────┼─> parity.test.mjs
    hand vectors ───────────────────────────────────────────────────────┘
    URL ⇄ design ──engine(design, volumes)──> {per member-quarter payout, tier, near-cliff}
                                         └──> verdict, table rows, cliff marks (same frame)

    payout(v, design, quarter):
      k = highest tier with v >= threshold_k
      base = 0 if k == 1
           = rate_k * v                                    if method_k == retro
           = P[k-1](thr_k) + rate_k * (v - thr_k)             if method_k == incremental
        (P[k-1](x) = tier k-1's own rule and method at volume x; P[1] = 0)
      growth = bonus * v if baseline > 0 and v*100 >= baseline*hurdle
      each multiply floors to the cent, as the Python engine does

---

## Implementation Units

**Readiness gate (U1-U5) closes before any view code (U7+).**

### U1. Pin anchors and vendor sources

**Goal:** Plan step one. Freeze the ground truth: vendored Payout Math rulebook and data, Reserve
Math's published earned figures, and two or three external framing sources, all with sources and
read dates.

**Requirements:** R16, origin brief section 4.

**Dependencies:** None.

**Files:**
- Create: `docs/ANCHORS.md`, `vendor/.gitattributes`, `vendor/payout-math/**`,
  `vendor/payout-math/MANIFEST.json`, `vendor/reserve-math/build/earned.json`,
  `vendor/reserve-math/MANIFEST.json`, `scripts/write-manifest.mjs`
- Test: `tests/vendor.test.mjs`, `tests/test_oracle.py` (vendor class)

**Approach:**
- Fetch first; vendor from origin/main at the pinned commits, never from a local checkout that may
  lag. Same file set and exclusions as Reserve Math (no `planted.csv`, no generation scripts
  besides `generate_universe.py`).
- ANCHORS.md entries: A1 rulebook (commit, file, hash); A2 Payout Math tier-family paid, over and
  under from vendored `build/results.json` `families.tier`, and the earned they net to; A3 Reserve
  Math volume-rebate earned, total and per distributor-quarter (in-quarter cents for all 80); A4-A6 external sources (URL, read date,
  quote under 15 words, "Used by: view 5 framing only; no rate or threshold taken").
- A2 and A3 must agree to the cent; if they do not, stop and report (bad news at full size).

**Patterns to follow:** `rebate-accrual-audit` `vendor/`, `docs/ANCHORS.md`; UTM Check
`scripts/write-manifest.mjs`, `tests/vendor.test.mjs`.

**Test scenarios:**
- Happy path: every vendored file's SHA-256 matches MANIFEST; the file set equals the manifest.
- Error path: a one-byte edit to a vendored CSV fails the test with the file named.
- Edge case: `planted.csv` is absent from the vendor tree.
- Happy path: A2's netted earned equals A3's total, 39,650,876 cents.

**Verification:** A fresh clone on Windows passes the hash tests (line endings untouched).

### U2. Freeze RULES.md

**Goal:** Write every definition the engine and views depend on, dated, before engine code.

**Requirements:** R1-R4, R15, R17, AE3, AE4.

**Dependencies:** U1.

**Files:**
- Create: `docs/RULES.md`; DECISIONS.md entries.

**Approach:**
- Sections: payout arithmetic (method definition above, floor per term, rate as integer
  millionths); constraints (thresholds strictly ascending, rates non-decreasing); within reach (at
  least 90% of a threshold and below it, per quarter; verdict counts distributors with any quarter
  within reach, and the copy says so); top-tier count definition; control bounds and steps; the
  five invariants verbatim from the brief (invariant 2 scoped to all-retroactive designs, since
  per-term floors can move it by a cent under mixed methods; invariant 3 relying on the rate
  constraint); a conditional annual-reset section (4x thresholds, summed 2024 baseline, treatment
  of distributors with partial 2024 history), frozen now so U10 only implements it; a controls
  section (per control: widget, typed entry allowed or not, clamp behaviour and message, focus
  order, aria-valuetext format); amendments log.
- Bounds and steps are chosen from the rulebook's structure, not from outcomes. Freeze before
  `volumes.json` exists, so no count is seen first.

**Test expectation:** none -- document; enforced by U4 tests.

**Verification:** RULES.md committed with a freeze date earlier than any engine commit.

### U3. Python oracle and static volumes

**Goal:** Produce the browser's data file and an oracle that scores arbitrary designs using the
vendored functions.

**Requirements:** R16, R17.

**Dependencies:** U1, U2.

**Files:**
- Create: `scripts/build_volumes.py`, `scripts/oracle.py`, `src/lib/data/volumes.json`,
  `tests/golden/oracle-designs.json`
- Test: `tests/test_oracle.py`

**Approach:**
- `build_volumes.py` reimplements the B3 netting and B1 enrollment test found in vendored
  `scripts/validate.py` `validate_statements` (its local `qual` dict is not returned), using that
  module's reader and `NON_B1`. Reserve Math `scripts/earned.py` does not compute volume; it is
  not the pattern. Output is integer cents
  only and rebuilt byte-identically.
- `oracle.py` imports the vendored functions unchanged. For non-published designs it implements the
  RULES.md definition in Python, checked against the vendored functions where they overlap. It
  emits golden outputs for a fixed, seeded set of designs (seed derived as SHA-256 of a fixed
  string, mod 2^32).
- Run all Python with `python -I`.

**Test scenarios:**
- Happy path: on the published design the oracle reproduces A3 per distributor-quarter and total
  to the cent.
- Integration: the oracle's generalised payout equals vendored `correct_rebate` for every
  published-design quarter, and vendored `rebate_cents(..., "incremental")` for all-incremental
  designs.
- Edge case: volume exactly at each threshold; growth at exactly 113%; a distributor-quarter not
  enrolled pays 0.
- Happy path: two runs of `build_volumes.py` produce byte-identical JSON with no floats.
- Integration: its volume equals `detail.qualifying_volume_cents` for every flagged statement in
  vendored `build/results.json`, and the published design on its volumes equals `earned.json`
  for all 80 distributor-quarters.

**Verification:** `tests/test_oracle.py` green; `volumes.json` committed and reproducible in CI.

### U4. JS engine with parity and invariants

**Goal:** The browser engine, proven identical to the oracle.

**Requirements:** R3, R15, R16, R17, AE1, AE2, AE3.

**Dependencies:** U2, U3.

**Files:**
- Create: `src/lib/engine/design.js` (validation, constraints), `src/lib/engine/payout.js`
  (payout, near-cliff, verdict aggregates; split only if it grows), `tests/golden/hand-vectors.json`,
  `docs/gates.md` (readiness section)
- Test: `tests/engine.test.mjs`, `tests/parity.test.mjs`, `tests/invariants.test.mjs`

**Execution note:** Hand vectors first, test-first; then a mutation check (`>=` to `>`, floor to
round) must turn the suite red.

**Approach:**
- Pure functions, no DOM. Rates are integer millionths parsed from strings; floor division done in
  integers, with an assertion that products stay under 2^53.
- `payout.js` also returns the counts and totals the views show, so views never compute.

**Test scenarios:**
- Covers AE1. Published design, a $400,000 quarter: 3.25% of $327,600 plus 5.25% of $72,400, each
  floored, hand-computed.
- Covers AE3. Threshold $50,700: $45,630.00 within reach, $45,629.99 not, $50,700.00 at tier.
- Edge case: tier k incremental at exactly v = threshold_k pays P_{k-1}(threshold_k); zero volume;
  volume one cent under and at each threshold; growth at exactly the
  hurdle and one cent under; no baseline.
- Happy path (parity): published design reproduces 39,650,876 cents total and every
  distributor-quarter in vendored `earned.json`.
- Integration: every design in `oracle-designs.json` matches the oracle to the cent per
  member-quarter.
- Covers AE2. Invariants, over seeded random valid designs: raising any rate never lowers total;
  all-retroactive, raising a threshold never raises total; switching any tier retro to incremental
  never raises any member's payout; reset reproduces parity; same design gives byte-identical
  output.
- Error path: a design violating ascending thresholds or non-decreasing rates is rejected, not
  computed.

**Verification:** Readiness gate items 2-3 pass in CI; mutation check recorded in `docs/gates.md`.

### U5. URL state codec

**Goal:** The design round-trips through the URL; bad URLs fall back safely.

**Requirements:** R13, R14, AE5, F2.

**Dependencies:** U4.

**Files:**
- Create: `src/lib/state/url.js`
- Test: `tests/url.test.mjs`, `tests/determinism.test.mjs`

**Approach:** Short, versioned query parameters; only non-default values are written; the parser
validates against RULES.md bounds and constraints. It returns the published design plus a reason
when anything fails. Encode and decode are pure (testable under node). One writer calls
`history.replaceState` only on a control's change event or a 250ms trailing debounce, inside a
try/catch (Safari throws after 100 calls in 30s). The page stays prerendered; decoding reads
`window.location.search` on the client before the first engine render, and a URL carrying design
parameters holds the verdict figures until decoded.

**Test scenarios:**
- Happy path: encode then decode returns an equal design for published, all-incremental, and
  seeded random designs.
- Covers AE5. A rate of "abc" loads the published design with a reason.
- Edge case: out-of-bounds value, thresholds out of order, unknown version, duplicated key, empty
  query.
- Happy path: the same URL gives byte-identical engine output across two runs.
- Integration (browser, U7): a scripted 200-step drag raises no page error and leaves a URL that
  decodes to the dragged design; opening a non-default URL paints the linked design's verdict
  first, never the published one.

**Verification:** Readiness gate closes: the readiness section of `docs/gates.md` filled with
evidence, logged.

### U6. App shell, guards, and deploy workflow

**Goal:** SvelteKit static shell in the house frame, with the static guards and a CI workflow
(verify and build only) in place before views. The Pages deploy job, domain job and name screen
wait for the owner's name decision and join the launch follow-up.

**Requirements:** R12, R20, R22.

**Dependencies:** U5. The owner's name decision blocks only the Pages project name and the title.

**Files:**
- Create: `package.json`, `svelte.config.js`, `vite.config.js`, `src/app.html`,
  `src/routes/+layout.svelte`, `src/routes/+layout.js`, `static/lailara/**`, `static/_headers`,
  `.github/workflows/deploy.yml` (verify and build jobs)
- Test: `tests/static.test.mjs`, `tests/browser/design-gate.e2e.mjs` (noindex and overflow
  skeleton)

**Approach:**
- Mirror UTM Check versions (kit 2.x, adapter-static, Svelte 5, Vite 8, Node 22, playwright-core
  1.60.0, Chromium job on ubuntu-24.04).
- Read the Lailara design system before any UI code; vendor lailara-frame v1.5.1 or later with
  hashes and a font weight check.
- Noindex meta plus header in place before any deploy exists. Workflow verify job sets up both
  Python 3.13 (`python -I -m unittest`, Reserve Math pattern) and Node 22, runs both suites and
  checks rebuilt artifacts are unchanged. No deploy job yet.
- Before any dependency is added, explain what it is and why to the owner (global rule): the list
  is the same as UTM Check's.

**Test scenarios:**
- Happy path: static test finds no em/en dash, no price wording, no `$<digit>` in source, no
  storage and no network calls; `replaceState` appears only in `url.js`.
- Happy path: browser test sees the robots meta tag and the `X-Robots-Tag` header on the preview build.

**Verification:** CI green on a PR; nothing deployed.

### U7. Verdict and design panel (views 1, 2)

**Goal:** First number on screen: the published design's verdict, and controls that change it.

**Requirements:** R1-R5, R7, R11, R12, R19, F1, F3, AE4.

**Dependencies:** U6.

**Files:**
- Create: `src/lib/views/Verdict.svelte`, `src/lib/views/DesignPanel.svelte`,
  `src/lib/copy.js`, `src/routes/+page.svelte`
- Test: `tests/copy.test.mjs`, `tests/browser/design-gate.e2e.mjs`

**Approach:**
- Before any view code: a short layout section in `docs/RULES.md`: view order, desktop two-pane vs
  stacked, single scroll with anchors for views 3-5, sticky verdict height budget at 375x812 and
  its compact one-line form.
- Verdict states enumerated, each with its sentence template and sign format, and pre-registered
  in the copy test before `copy.js` exists: published, pays more, pays less, zero near-cliff, zero
  top-tier, annual unanchored. A modified design is always marked by the signed delta against
  published.
- Controls follow the RULES.md controls section: native range inputs with steppers, at least 44px,
  published tick mark on each, the rate floor clamped like thresholds. One Reset button and one
  Copy link button with visible confirmation.
- Accessibility: visible focus, aria-valuetext in dollars or percent, the verdict announced through
  a debounced polite live region.

**Test scenarios:**
- Happy path: the published design shows the parity total, "+$0", and the near-cliff and top-tier
  counts from the engine.
- Covers AE4. Dragging Tier 2's threshold toward Tier 3 stops one step below it.
- Covers F3. After changes, Reset returns every control to its tick and the URL to empty.
- Edge case: at 375px every control's hit area is at least 44px.

**Verification:** View 1 with the published design renders in the browser test.

### U8. Member table (view 3)

**Goal:** Per-distributor comparison, sortable by delta, stacking at 640px.

**Requirements:** R8, R20.

**Dependencies:** U7.

**Files:**
- Create: `src/lib/views/MemberTable.svelte`
- Test: `tests/browser/design-gate.e2e.mjs`

**Approach:** Rows come from the engine; full-year totals by default, with the quarter scope
shared with the cliff map. Default sort is by absolute delta, descending, ties by name. The sort control sits outside
the hidden header so sorting still works on phones (UTM Check left this gap).

**Test scenarios:**
- Happy path: 20 rows; deltas sum to the verdict delta.
- Edge case: at 640px rows render as labeled blocks with no horizontal overflow; sort works.

**Verification:** Breakdown sums to the verdict in a test.

### U9. Cliff map (view 4)

**Goal:** Volumes on an axis, thresholds as lines, near-cliff members marked, moving with drags.

**Requirements:** R9, R21.

**Dependencies:** U7.

**Files:**
- Create: `src/lib/views/CliffMap.svelte`
- Test: `tests/browser/design-gate.e2e.mjs`

**Approach:** One quarter at a time with a quarter selector (quarterly reset), shared with the
member table's quarter scope. Marks come from the engine; the map never computes reach itself.
Marks are encoded by shape as well as colour; the near-cliff members for the quarter are also
listed as text, which is the map's accessible equivalent. Chart rules from the design system. Measure the
latency here: drag-to-paint under 100ms at 4x CPU throttle decides SVG vs canvas.

**Test scenarios:**
- Happy path: the count of marked members equals the engine's per-quarter near-cliff count.
- Integration: moving a threshold moves its line and changes the marked set as the engine says.
- Accessibility: an axe (or equivalent) check passes on the page with the map present.
- Performance: a scripted drag across a threshold updates every view under 100ms at 4x throttle,
  and no long task appears.

**Verification:** Latency recorded in the design section of `docs/gates.md`.

### U10. Reset period toggle (owner-gated)

**Goal:** Quarterly vs annual reset, if the owner keeps it in v1.

**Requirements:** R6.

**Dependencies:** U4, U9. Skipped entirely if the owner cuts it; no other unit depends on it.

**Files:**
- Modify: `src/lib/engine/payout.js`, `src/lib/state/url.js`, `src/lib/views/DesignPanel.svelte`,
  `src/lib/views/CliffMap.svelte`, `docs/RULES.md` (amendment)
- Test: `tests/engine.test.mjs`, `tests/invariants.test.mjs`, `tests/test_oracle.py`

**Approach:** Annual mode implements the conditional annual section frozen in U2. The oracle
scores annual mode through its design-parameterised path (the vendored functions read the
quarterly thresholds and are used only as a cross-check on the published quarterly design).
Switching modes rescales thresholds with a visible notice; the quarter selector hides. Re-run the
readiness-gate suite as part of verification.
The page states that annual mode has no published anchor.

**Test scenarios:**
- Happy path: annual mode on a hand-built two-member fixture matches hand-computed values.
- Integration: every invariant still holds in annual mode; quarterly remains the default and
  parity is unchanged.

**Verification:** Parity unchanged; annual figures labelled as unanchored.

### U11. Method and limits (view 5) and design gate

**Goal:** The honesty view and the pre-registered design gate.

**Requirements:** R10, R11, R18-R22.

**Dependencies:** U8, U9 (U10 if kept).

**Files:**
- Create: `src/lib/views/Method.svelte`; Modify: `docs/gates.md` (design section)
- Test: `tests/browser/design-gate.e2e.mjs`, `tests/static.test.mjs`

**Approach:** Plain statement of the static-volume limit; what the published design gets right;
anchors A1-A6 with links; `[MAX: practitioner note]` placeholder. Cold read by a fresh agent with
nav visible. Screenshots at 375 and 1440 uploaded from CI.

**Test scenarios:**
- Happy path: no element scrolls sideways at 375 or 1440; tables stack at 640.
- Happy path: the method view contains the static-volume limit sentence and links each anchor.
- Edge case: the launch test (separate, run at launch) fails while the placeholder is present.

**Verification:** the design section of `docs/gates.md` has every gate item with result and evidence, including
the cold read and the manual phone reading.

---

## System-Wide Impact

- **Interaction graph:** None on other repos. Payout Math and Reserve Math are read at pinned
  commits and never edited (Payout Math deploys on push).
- **Unchanged invariants:** the published rulebook and both published figures. If a parity test
  fails, the JS engine changes; the anchors never do.
- **Integration coverage:** oracle-to-JS golden designs prove cross-language identity beyond the
  published design.

---

## Risks & Dependencies

| Risk | Mitigation |
|------|------------|
| JS rounding differs from Python on edge values | Integer millionths, floor helper, hand vectors at boundaries, mutation check |
| Engine self-validates (golden values from the same code) | Hand-computed vectors plus independent oracle; Python never imports JS or vice versa |
| Within-reach count tuned after seeing data | Frozen in RULES.md before volumes.json exists; freeze date checked against git history |
| Drag latency over 100ms on phones | Verdict paints first; measured at 4x throttle; canvas fallback for the cliff map |
| Name not settled before first deploy (Pages names are permanent) | U6 builds and tests but does not deploy until the name decision |
| Annual mode has no anchor | Owner decides scope; if kept, labelled unanchored on the page |

---

## Documentation / Operational Notes

- DECISIONS.md records every fork above, flagged for Max's review.
- README follows the house template once the name is set; live URL only at launch.

---

## Sources & References

- **Origin document:** [docs/brainstorms/2026-12-12-tier-math-requirements.md](../brainstorms/2026-12-12-tier-math-requirements.md)
- Brief: [docs/BRIEF.md](../BRIEF.md)
- `lailarallc/rebate-payout-validator` @ 557ac5c; `lailarallc/rebate-accrual-audit` @ 751073d;
  `lailarallc/utm-tracking-preflight` @ 74f23b2 (pattern reference only)
