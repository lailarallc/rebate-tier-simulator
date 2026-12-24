# rebate-tier-simulator — Handoff Log

Session-by-session state. Updated by /log mid-session and /wrap at
session end.

For durable choices, see DECISIONS.md.
For the current work arc, see PLAN.md.
For things that didn't work, see FAILURES.md.

---

## 2026-12-23 — 2027 refresh

**Did:** Frame 1.6.0 (2027 colors, Source Serif 4, shared tab icon), header link to the write-up,
three-lane footer, a first-person line, "Who Gains, Who Loses, and What the Move Costs" on view 1
with a worked example, "How to Check These Figures", title-case headings, red removed from the
eyebrow and the cliff map.

**State:** 128 node tests, 30 Python tests, 16 browser tests and 3 launch tests pass. Published
total unchanged. Checked at 1440 and 375; nothing scrolls sideways.

**Next:** new screenshot, video and share image, once and last.

---

## 2026-12-12 — Project initialized and planned

**Started from:** Brief `docs/BRIEF.md` (copied from `projects/TIER_MATH_BRIEF.md`, SHA-256 identical).

**Did:** /new-project (Heavy; private repo lailarallc/rebate-tier-simulator; tag v0.1-foundation;
tracker row added; Bridge offline, skipped). /ce:brainstorm (headless) wrote
`docs/brainstorms/2026-12-12-tier-math-requirements.md`. /ce:plan wrote
`docs/plans/2026-12-12-001-feat-tier-math-simulator-plan.md`; ce-doc-review (4 reviewers) applied
about 20 fixes. PLAN.md and DECISIONS D1-D11 written. /plan-eng-review and /plan-ceo-review not
run: gstack is not installed.

**State:** Plan only, on branch plan/initial (not yet on main). No code, no vendor tree yet.
ANCHORS.md and vendoring are plan step U1.

**Open for owner:** tool name (blocks deploy and copy), reset toggle keep or cut (U10),
practitioner note words (view 5), the plan's size against the one-week estimate.

**Next:** Merge plan/initial to main. Then U1: fetch both upstream repos, vendor at the pins in
D2, write MANIFESTs and `docs/ANCHORS.md`.

---

## YYYY-MM-DD HH:MM — Project initialized

**Started from:** New project setup.

**Did:** Created repo, set up CLAUDE.md/DECISIONS.md/HANDOFF.md/PLAN.md/
FAILURES.md, configured slash commands, ran 95% confidence prompt
in chat.

**State:** Foundation in place. PLAN.md arc defined. Ready to begin
work.

**Next:** [First task from PLAN.md]

---

## 2026-12-12 — Readiness gate (U1-U5) passed locally

**Owner answers recorded:** name Tier Math (screen first; fallback Threshold Math), U10 kept and
last, practitioner note stays a placeholder, plan size accepted, D1-D11 approved. Owner said
"local commit only": nothing pushed since. Local main fast-forwarded to plan/initial (a187207);
origin/main still at the scaffold b646bd1.

**Did:** Name screen (`docs/name-screen.md`): Tier Math SCREENS BADLY (tiermath.com is a live
pricing-tier SaaS directory); Threshold Math clear. Owner has not ruled. U1 anchors and vendor
trees; U2 RULES.md frozen before any data or engine; U3 Python oracle and volumes.json; U4 JS
engine, parity, invariants, mutation check; U5 URL codec. Evidence: `docs/gates.md`.

**State:** branch build/readiness in worktree rebate-tier-simulator-plan, all local. 73 node and
24 Python tests pass. No CI yet (U6), so "green in CI" is open.

**Learned:** importing vendored Python writes `__pycache__` into vendor/ and breaks the manifest
check; scripts set `sys.dont_write_bytecode = True`.

**Next:** owner rules on the name; owner says whether to push main and build/readiness. Then U6.

## 2026-12-12 — Threshold Math built through U9 + view 5; noindex preview live

**Did:** name ruling logged (Threshold Math; Tier Math failed). D12-D15. SvelteKit shell in
lailara-frame v1.5.1; five views; CI (Python oracle, rebuild check, node suite, Chromium design
gate); PR #1 merged; preview at https://thresholdmath.pages.dev (noindex, no domain). Gate results
in `docs/gates.md`.

**Learned:** lailara-frame's 640px rule sets overflow-x: hidden on `.lailara-container`, which
breaks position: sticky, so the page uses its own container. A measured-width chart in a grid
column needs `minmax(0, 1fr)`. Full-page screenshots skip content-visibility: auto sections.

**Open:** real-phone reading (owner); intro, verdict sentence, practitioner note (owner); U10 reset
toggle (last); launch = domain job, remove noindex, `npm run test:launch` green.

## 2026-12-12 — Owner copy placed; U10 annual reset built

**Owner:** D13-D15 approved; intro and verdict sentence supplied verbatim; practitioner note
waits for Shawn (fallback: retitle "What the sources say" and write it from the FTC and Chen and
Robinson anchors).

**Did:** INTRO and VERDICT_SENTENCE placed verbatim (D16). U10: annual reset in engine, oracle
(22 annual goldens), URL (`p=a`), clamp (x4 / divide by four), all views; RULES amendment 2.
Suites: node 124, Python OK, browser 16.

**Open:** practitioner note; real-phone reading; launch (domain job, remove noindex,
`npm run test:launch`).

## 2026-12-12 — Design gate closed

Owner's real-phone reading passed ("it works"; model not recorded). Design gate PASS on every
item. **Open:** practitioner note; launch (domain job, remove noindex, `npm run test:launch`).

## 2026-12-12 — Launched

"What the sources say" replaces the practitioner placeholder (D17). noindex removed, canonical
and domain job added; launch guard in CI. Live: https://thresholdmath.lailarallc.com.
**Open:** repo visibility (private; owner's call). Nothing else in PLAN.md.
Launch check passed (docs/gates.md). Zone-wide finding: Cloudflare bot-detection script blocked
by the CSP on the custom domain, same on UTM Check; owner's call.

## 2026-12-12 — Sources edit, code review, improve pass, then /publish

- View 5 paragraph 3 replaced with the owner's sentence; vendor source removed (D18, PR #8, live).
- Whole-repo ce-code-review: no P0/P1, security clean; fixes merged in PR #9 (D19), live.
- /improve: CLAUDE.md filled, FAILURES.md filled, Improvement history entry in PLAN.md.
- **Next:** /publish (repo still private). Deferred items listed in PLAN.md improvement history.

## 2026-12-12 19:40

**Started from:** Site launched; repo private; /publish gate failed (no code review or /improve on record).

**Did:** Owner's growth sentence in view 5, vendor source removed (D18, PR #8). Whole-repo
ce-code-review, eight reviewers, no P0/P1 (D19, PR #9): copy link built from the design on screen,
URL writer retries throttled writes, stale threshold notes clear on period switch, typed-entry
error clears on value change. /improve: CLAUDE.md filled, FAILURES.md filled (PR #10). /publish:
all gates passed; owner confirmed after the email check (same address public on Payout Math);
repo flipped public. Description, homepage and topics set to match the sibling repos.

**State:** Public repo, live site at main, all suites green (node 126, Python, launch 3, browser 16).
Health tracker row updated (code review, improve, dep audit: 2026-12-12).

**Next:** Nothing required. Deferred, in PLAN.md improvement history: SvelteKit 3 upgrade (dev-only
audit findings); hand-worked quarterly verdict fixture; clamp-branch tests; typed-entry error
persists if Reset leaves the value unchanged; scope/quarter/sort not in the URL. Next /improve due
2026-12-26.


## 2026-12-16

**What changed:** Max's sign-off on the live page recorded, 2026-12-16 (docs/gates.md).

**Why:** Owner's step 14.

**State:** Live site at main a1aa78f, unchanged. The case study is live at https://lailarallc.com/work/threshold-math in Shawn's copy (website PR #50). It is listed on /work beside Reserve Math, on /rebate-data and in the sitemap. The profile README row is merged (MsShawnP/MsShawnP PR #3).

**Next:** Nothing required. Next /improve due 2026-12-26.

---

## 2026-12-21 13:43

**What changed:** SvelteKit moved to 2.70.4 and the other build tools updated within their major versions; cookie held at 0.7.2 or later by an npm override.

**Why:** OPEN-ITEMS #75: Dependabot and code-scan alerts.

**State:** The new build matches the old one pixel for pixel at 1440 and 375. 126 Node, 30 Python, 3 launch and 16 browser tests pass. Nothing visitors see changed. Four SvelteKit alerts stay open: their only fix is version 3, and they concern server features this static site does not use.

**Next:** Nothing open from this change.

---

## 2026-12-24 10:42

**What changed:** Voice v3 replaces the Economist style bullet.

**Why:** Shawn approved voice v3 on 2026-12-23; it replaces the Economist voice.

**State:** `CLAUDE.md` only; no code or figure changed. The repo's own rule stays in the bullet.

**Next:** Nothing open from this change.

---
