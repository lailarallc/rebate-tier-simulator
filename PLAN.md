# rebate-tier-simulator — Current Work Plan

The current arc of work. Updated when the arc changes, not every
session. For session-by-session state, see HANDOFF.md.

Full plan: `docs/plans/2026-12-12-001-feat-tier-math-simulator-plan.md` (from /ce:plan, doc
review applied). Requirements: `docs/brainstorms/2026-12-12-tier-math-requirements.md`.
Brief: `docs/BRIEF.md`.

---

## Goal

Tier Math (working name) passes its readiness gate and design gate: the published Galewick
design reproduces $396,508.76 earned to the cent in the browser, and a program owner can drag
the design on a 375px phone and read the verdict in 30 seconds.

## Why this arc, why now

Third reader on the Galewick universe (program owner, beside auditor and CFO). Brief dated
2026-12-12.

## Business question this arc answers

Drag the thresholds and rates; what does the program pay, who gets it, and who sits within reach
of a cliff?

## Tasks

Readiness gate (U1-U5) closes before any view code.

- [x] U1. Pin `docs/ANCHORS.md` with sources; vendor rebate-payout-validator @ 557ac5c and Reserve
      Math `build/earned.json` @ 751073d, hash-checked (plan step one)
- [x] U2. Freeze `docs/RULES.md` (method definition, constraints, within reach = 90% of a
      threshold, invariants, controls, layout, conditional annual section)
- [x] U3. Python oracle and `src/lib/data/volumes.json`
- [x] U4. JS engine: hand vectors, parity to the cent, invariants, mutation check
- [x] U5. URL state codec (readiness gate closes)
- [x] U6. SvelteKit shell, static guards, CI (verify and build only; no deploy until named)
- [x] U7. Verdict and design panel (views 1, 2)
- [x] U8. Member table (view 3)
- [x] U9. Cliff map (view 4) and latency measurement
- [x] U10. Reset period toggle (only if the owner keeps it)
- [x] U11. Method and limits (view 5) and design gate

## Out of scope for this arc

- Launch: deploy job, domain, name screen, noindex flip, case study, /work card, /publish,
  README row (owner-gated: name, publishing)
- Behavioural volume response, eligibility, install bonus, member count, volumes (v2 candidates)
- Storage, accounts, export

## Definition of done for this arc

- [x] `docs/gates.md` readiness section: parity per distributor-quarter and total, invariants,
      mutation check, all green in CI
- [x] `docs/gates.md` design section: cold read, 375px thumb use, no sideways scroll at 375 and
      1440, drag under 100ms at 4x throttle plus one real-phone reading, guardrail, honest both ways
- [x] Owner questions answered or recorded as open (name, reset toggle, practitioner note)

---

## Arc history

---

## Improvement history

<!-- Entries are added by /improve — don't delete this section -->

### 2026-12-12 — Improvement pass
- **Trigger:** user-initiated, ahead of /publish.
- **What was reviewed:** workflow files, code, tests, dependencies, docs, git hygiene; whole-repo
  ce-code-review (eight reviewers, D19) including security.
- **What was fixed:** code review fixes in PR #9 (copy link matches screen, URL writer retries a
  throttled write, stale notes clear, writer and invariant tests); CLAUDE.md stack, entry point,
  name and voice filled; three failures captured in FAILURES.md.
- **Deferred:** SvelteKit 3 upgrade (npm audit: 1 high, 2 low in dev-only SvelteKit 2 / cookie;
  the advisories cover form actions, remote functions and cookies, which a fully static build
  does not use; runtime audit 0); hand-worked quarterly verdict fixture; extra clamp-branch tests;
  tests mirroring src/; oracle rebuild test writing to a temp dir; view state (scope, quarter,
  sort) in the URL. See D19.
- **Next review:** 2026-12-26.
