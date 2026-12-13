# rebate-tier-simulator — Failure Log

What was attempted that didn't work, why it didn't work, and what was
tried next.

Lower bar than DECISIONS.md — capture failures even when they didn't
produce a durable rule. The whole point: future-you (or future-Claude)
shouldn't re-attempt dead ends because the lesson got lost.

---

## Format

### YYYY-MM-DD — [One-line failure description]

**Attempted:** [What was tried]

**Why it didn't work:** [Concrete reason, not "it broke." If the
failure mode was technical, name the specific issue. If the failure
mode was scope or approach, name that.]

**What we tried instead:** [The next attempt, which may also have
failed and may have its own entry below]

**Status:** Resolved / open / abandoned

**Tags:** [keywords for future text-search — e.g., "rendering, pandoc,
quarto" or "scope, scrollytelling, decoration"]

---

## Entries

[New entries get added here, most recent at the top]

### 2026-12-12 — Squash merge fired before the second commit was pushed

**Attempted:** Pushed a branch, opened a PR with auto-merge, then pushed a second commit (the PLAN
tick) to the same branch.

**Why it didn't work:** The squash merge ran on the first push, so the second commit never reached
main.

**What we tried instead:** A follow-up PR (#7). Push every commit before merging.

**Status:** Resolved

**Tags:** git, squash, auto-merge, PR

### 2026-12-12 — Local 4x-throttle drag timings read 106-690ms

**Attempted:** Measured the drag latency gate (R21, under 100ms at 4x CPU throttle) locally.

**Why it didn't work:** Other sessions held the machine at 100% CPU. Main's build, measured
interleaved with the same run, gave 72-98ms, so the slowdown was the machine, not the code.

**What we tried instead:** Treat the clean CI runner as the gate (worst 34ms). A local perf failure
on a loaded machine is not evidence of a regression.

**Status:** Resolved

**Tags:** performance, playwright, throttle, CI

### 2026-12-12 — page.addStyleTag blocked by the page's own CSP

**Attempted:** Injected a style tag from the browser test to force a layout state.

**Why it didn't work:** static/_headers sets a CSP without unsafe-inline styles, so the injected
tag was refused.

**What we tried instead:** el.style.setProperty on the element, which the CSP allows.

**Status:** Resolved

**Tags:** csp, playwright, browser test

