# rebate-tier-simulator — Decisions Log

Permanent record of choices that should survive session turnover.
If a decision is reversed, strike it through and add the replacement
below — don't delete.

---

## Format

Each entry:
- **Date** — when decided
- **Decision** — one sentence, imperative voice
- **Why** — the reasoning, including what was tried and rejected
- **Scope** — what this applies to (file, chunk, deliverable, or "global")
- **Do not** — explicit anti-instructions, if any

---

## Architecture & Pipeline

All entries below: 2026-12-12, decided under the fork policy, **flagged for Max's review**.
Each is reversible.

### 2026-12-12 — D1. Tier: Heavy.
- **Why:** Both rebate-lane siblings are Heavy; the brief names /ce gates and a design gate.
- **Scope:** global

### 2026-12-12 — D2. Vendor Payout Math at origin/main 557ac5c; Reserve Math earned.json at 751073d.
- **Why:** Fleet pattern (Reserve Math D3). 557ac5c's vendored files are byte-identical to Reserve
  Math's pin 75d6315 (`git diff --stat` empty on data, rules, scripts, build); pin the current main.
- **Scope:** vendor/
- **Do not:** edit either upstream repo from here; vendor generation code other than
  generate_universe.py; vendor planted.csv.

### 2026-12-12 — D3. Parity anchor is earned, not paid: 39,650,876 cents.
- **Why:** The simulator computes what rules pay. Reserve Math publishes it directly; Payout Math's
  tier family paid 40,197,121 − over 966,694 + under 420,449 nets to the same figure. Paid
  includes planted defects no design can reproduce.
- **Scope:** parity tests, ANCHORS A2/A3

### 2026-12-12 — D4. JS port with the Python engine as CI oracle, not Pyodide (brief Q5).
- **Why:** Drag under 100ms and fast first paint rule out a Python runtime download; parity tests
  catch drift.
- **Scope:** src/lib/engine, scripts/oracle.py

### 2026-12-12 — D5. Per-tier method control replaces the single retro/incremental toggle.
- **Why:** The published design is mixed (Tiers 2-3 retroactive, Tier 4 incremental); one toggle
  cannot represent it. Table B2 publishes a method per tier, so each control maps to a rule.
  Incremental at tier k = P_{k-1}(threshold_k) + floor(rate_k × (v − threshold_k)); reproduces
  Python `correct_rebate` and `rebate_cents(..., "incremental")`.
- **Scope:** engine, RULES.md

### 2026-12-12 — D6. Thresholds strictly ascending; rates non-decreasing.
- **Why:** With a descending rate, switching a tier to incremental can raise a payout, breaking
  the brief's frozen invariant 3.
- **Scope:** controls, URL validation

### 2026-12-12 — D7. Within reach = at least 90% of a threshold and below it, per quarter (brief Q3).
- **Why:** Brief suggests 10%; frozen before any count is computed (pre-registration). The verdict
  counts distributors with any quarter within reach; the cliff map shows the per-quarter count.
- **Do not:** tune after seeing the count.

### 2026-12-12 — D8. Stack: SvelteKit 2 + adapter-static + Svelte 5 + Vite 8 at repo root;
node:test for JS; Python 3.13 stdlib `python -I` for the oracle.
- **Why:** Matches UTM Check (the client-side sibling) and the rebate lane's Python oracle pattern.
  Dependencies are the same as UTM Check's; each will be explained before install.
- **Scope:** global

### 2026-12-12 — D9. Live compute in the browser for payouts only; data precomputed and bundled.
- **Why:** Departure from the fleet's static-precompute line, required by the brief's drag
  interaction. Volumes are a bundled JSON module, no runtime fetch.

### 2026-12-12 — D10. "Mid-range phone" = Chromium at 375x812 with 4x CPU throttle, plus one
real-phone reading in gates.md.
- **Why:** CI cannot hold a phone; 4x throttle is the common mid-tier proxy.

### 2026-12-12 — D11. No deploy job until the tool name is settled.
- **Why:** Cloudflare Pages project names cannot be renamed; name is owner-class.

### 2026-12-12 — D12. Name is Threshold Math (owner ruling); D11 lifted.
- **Ruling:** Tier Math failed the name screen; owner chose Threshold Math, domain
  thresholdmath.lailarallc.com. Repo name unchanged. See `docs/name-screen.md`.
- **Effect:** deploy job allowed. Owner asked for a noindex preview with the domain unattached.

### 2026-12-12 — D13. The preview is the Pages production deployment on thresholdmath.pages.dev, noindex, no domain.
- **Call:** Pages project `thresholdmath` (the domain's label), deployed from main by the org
  reusable workflow. The page and `_headers` carry noindex; no domain job exists. Launch = add the
  domain job, remove both noindex markers (`npm run test:launch` fails until both are gone and the
  `[MAX: ...]` placeholders are filled).
- **Why:** the reusable workflow deploys only the production branch; a branch-preview deploy would
  set the project's production branch to the preview branch on first create. Project names cannot
  be renamed, so the name is taken from the owner's domain, not invented.
- **Review:** decided under the fork policy; flagged for Max.

### 2026-12-12 — D14. CSP allows style attributes (style-src-attr 'unsafe-inline'); scripts stay hash-only.
- **Why:** slider ticks are positioned with a style attribute. An attribute cannot run script; the
  script policy is unchanged. UTM Check allowed one hashed attribute; this page needs a value per
  control.

### 2026-12-12 — D15. Member table and cliff map use content-visibility: auto.
- **Why:** on a phone the two views sit below the controls while a slider moves; skipping their
  paint until scrolled to keeps the drag under 100ms at 4x CPU throttle (worst run 90ms before,
  51 to 72ms after). Their DOM still updates on every change; the browser test checks both.

---

## Data & Schema

[Decisions about data sources, schemas, transformations]

---

## Visualization

[Chart conventions, palette decisions, interactivity choices]

---

## Output Formats

[Decisions about deliverable formats, structure, organization]

---

## Writing & Voice

[Voice, style, terminology decisions specific to this project]

---

## Reversed / Superseded

When a decision is overturned:
1. Strike through the original entry above (don't delete)
2. Add a new entry below with the replacement decision
3. Note the link in both directions

This preserves the history of why something is the way it is.

### 2026-12-12 — D16. Owner copy placed verbatim; the annual reset is a field absent by default.
- **Owner:** D13 to D15 approved. Intro and verdict sentence supplied verbatim and placed in
  `src/lib/copy.js` (INTRO, VERDICT_SENTENCE), guarded by tests/copy.test.mjs. The practitioner
  placeholder stays until the owner supplies it.
- **Call (U10):** a design resets quarterly unless it carries `reset: 'annual'`. Keeps the
  published design, the 66 quarterly oracle designs and every existing URL byte-identical; the
  oracle gained 22 annual designs drawn after them. Alternative considered: a required `reset`
  field on every design, which would rewrite every golden and the parity check for no gain.
- **Finding (reported, not acted on):** under the annual default (thresholds 4x), Galewick pays
  $375,873.33, $20,635.43 less than published; 3 distributors within reach, 2 at Tier 4. Annual
  flooring also moves some all-Tier-2 distributors by +$0.02.
- **Review:** decided under the fork policy; flagged for Max.

### 2026-12-12 — D17. Launch: "What the sources say" replaces the practitioner note; site indexable on thresholdmath.lailarallc.com.
- **Owner:** "rewrite as what sources say"; launch delegated ("Claude Code can do the launch and
  all that").
- **Did:** the section is written from A4-A6 only, with the published jumps computed by the
  engine; no new source, no figure taken from a source. noindex removed from the page and the
  headers together; canonical set to the custom domain; domain job added (UTM Check pattern);
  `npm run test:launch` now runs in CI, so noindex or a placeholder can't come back unnoticed.
- **Not done:** the repo stays private. Making it public is a separate visibility flip, not part
  of "launch"; asked of the owner.
- **Perf note:** the local throttled drag read 85-105ms worst case on a machine at 100% CPU; main's
  build read 72-98ms under the same load, so the change is not the cause. CI is the gate.

### 2026-12-12 — D18. Vendor source removed from "What the sources say" (owner).
- **Owner:** paragraph 3 replaced verbatim with "Growth rebates pay for growth above a baseline.
  Galewick's growth bonus does that against the same quarter of 2024." Enable (A6) removed from
  the source list. Galewick is introduced as invented in the intro and in "What it cannot tell
  you", both above the section.

### 2026-12-12 — D19. Whole-repo code review before going public (ce-code-review).
- **Scope:** everything since the plan commit a187207. Reviewers: correctness, adversarial,
  security, testing, maintainability, project-standards, Python, agent-native. Security found
  nothing exploitable; no P0 or P1 from any reviewer.
- **Fixed:** Copy link now builds the link from the design on screen, and the URL writer keeps a
  design that a throttled replaceState refused and retries it (before, the address bar and the
  copied link could lag the screen after rapid key repeats). Threshold notes clear on a reset-period
  switch. A typed-entry error clears when the value changes another way. One clonePublished helper
  replaces two hand copies; yearOf runs once per distributor. Tests added for the writer's timer
  and retry paths; invariant 4 now asserts the published rules are untouched.
- **Left for later (recorded, not blocking):** CLAUDE.md stack and entry-point lines are still the
  scaffold placeholders and the voice line is unfilled (owner edits that file); tests sit flat in
  tests/ rather than mirroring src/; verdict() quarterly counts have no hand-worked fixture; more
  clamp-branch cases; the oracle rebuild test overwrites tracked files; oracle.py loads data at
  import; scope, quarter and sort are view state not kept in the URL.

## 2026-12-23 — 2027 refresh: frame 1.6.0, and who gains, who loses and the cost

- **Decision (owner, 2027 plan):** Threshold Math takes its pass: the 2027 frame, colors and tab icon, a first-person line in voice v3, and its upgrade.
- **Upgrade.** `verdict()` now returns who is paid more and who is paid less than under the published rules, with each sum. Gains less losses equal the change in payout (tested on 400 random designs). View 1 shows the three figures once a rule is moved, and one button applies a worked example: the Tier 2 threshold up by one step of ten thousand dollars.
- **Frame.** Re-vendored from lailara-frame main at 30d5e03 (version 1.6.0). The manifest records the commit and the version, not a tag: the v1.6.0 tag could not be pushed from the session that vendored it.
- **Colors.** The eyebrow and the threshold lines on the cliff map were red. Red is for errors and delete only (owner rule), so both are now logo green. The control's held-value note stays red: it is a validation message.
- **Owner copy unchanged.** INTRO and VERDICT_SENTENCE are verbatim. Headings are title case (owner ruling, 2026-12-22); the browser test's heading check follows.
- **Not added:** the one-page PDF, number links and ranges. Those are for the ten best tools, and this is not one of them.

