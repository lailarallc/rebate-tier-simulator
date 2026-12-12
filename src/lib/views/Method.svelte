<script>
	// View 5: what the engine is, how parity was proven, what the page cannot do, sources. Figures
	// about the published rules are computed from the engine, never typed.
	import { PUBLISHED } from '../engine/design.js';
	import { jumpAt } from '../engine/payout.js';
	import { formatCents, formatDollars, formatRate } from '../copy.js';

	let { parityCents } = $props();
	const [t2, t3, t4] = PUBLISHED.thresholds;
	const [r2, r3, r4] = PUBLISHED.rates_ppm;
	const PAYOUT_REPO = 'https://github.com/lailarallc/rebate-payout-validator/tree/557ac5c4bdab60b9918cbbcb2746a8a6a210b085';
	const RESERVE_REPO = 'https://github.com/lailarallc/rebate-accrual-audit/tree/751073dacc7dc5a98533052c639101696302fab4';
</script>

<section class="method" id="method" aria-labelledby="method-title">
	<h2 id="method-title" class="ll-section-title">Method and limits</h2>

	<div class="ll-column">
		<h3>What the page computes</h3>
		<p>
			Each quarter, each distributor's qualifying volume (equipment purchases less returns credited in the quarter) is
			placed in the highest tier whose threshold it meets or passes. Under a retroactive tier the rate pays on every
			dollar of the quarter. Under an incremental tier the page pays what the tier below pays at the threshold, plus the
			tier's rate on the dollars above it. The growth bonus pays its rate on the whole quarter when volume is at least the
			hurdle share of the same quarter of 2024. Each amount is rounded down to the cent, as the program rules require.
		</p>

		<h3>How it was checked</h3>
		<p>
			Under the published rules the page pays {formatCents(parityCents)} for 2025. That is the figure the
			<a href="https://payoutmath.lailarallc.com" target="_blank" rel="noopener">Payout Math</a> audit and the
			<a href="https://reservemath.lailarallc.com" target="_blank" rel="noopener">Reserve Math</a> accrual both reach, and
			it matches them to the cent for every distributor in every quarter. The arithmetic in this page was also checked
			against the Python engine behind both tools on the published rules and on a set of designs drawn at random, and
			against frozen rules: raising a rate never lowers the total, and switching a tier from retroactive to incremental
			never raises any distributor's payout.
		</p>

		<h3>What the published rules get right, and what they cost</h3>
		<p>
			Tier 4 is incremental. Crossing {formatDollars(t4)} adds {formatCents(jumpAt(4, PUBLISHED))} to the quarter: the
			{formatRate(r4)} rate pays only on dollars above the threshold, so there is no step for a distributor to buy into at
			the top. Tiers 2 and 3 are retroactive. Crossing {formatDollars(t2)} adds {formatCents(jumpAt(2, PUBLISHED))} at once
			({formatRate(r2)} on every dollar), and crossing {formatDollars(t3)} adds {formatCents(jumpAt(3, PUBLISHED))}, as
			{formatRate(r3)} replaces {formatRate(r2)} on the whole quarter.
		</p>

		<h3>What it cannot tell you</h3>
		<p>
			Volumes do not move. The page shows what a design would have paid on the volume Galewick's distributors actually
			bought in 2025, not what volume a design would produce. A distributor just short of a threshold might buy more to
			cross it, or pull an order forward; the page does not model that. It does not model eligibility changes, new
			distributors, or the install bonus. Galewick and its distributors are invented; no real program's rates or structure
			are used.
		</p>

		<h3>Sources</h3>
		<ul class="sources">
			<li>
				Galewick program rules and 2025 data: <a href={PAYOUT_REPO} target="_blank" rel="noopener"
					>rebate-payout-validator at commit 557ac5c</a
				>, the engine behind Payout Math.
			</li>
			<li>
				Earned volume rebate by distributor and quarter: <a href={RESERVE_REPO} target="_blank" rel="noopener"
					>rebate-accrual-audit at commit 751073d</a
				>, the engine behind Reserve Math.
			</li>
			<li>
				Why a retroactive threshold is a cliff: Daniel P. O'Brien,
				<a href="https://www.ftc.gov/reports/all-units-discounts-double-moral-hazard" target="_blank" rel="noopener"
					>"All-units Discounts and Double Moral Hazard"</a
				>, FTC Bureau of Economics Working Paper 316, 2014. An all-units discount is discontinuous at its threshold.
			</li>
			<li>
				Retroactive against incremental schedules: Rachel Chen and Lawrence Robinson,
				<a href="https://ideas.repec.org/a/taf/uiiexx/v44y2012i3p199-214.html" target="_blank" rel="noopener"
					>"Optimal multiple-breakpoint quantity discount schedules for customers with heterogeneous demands"</a
				>, IIE Transactions, 2012. They find the supplier "at least as well off under the optimal incremental discount
				schedule", with the advantage shrinking as breakpoints multiply.
			</li>
			<li>
				Growth rebates against a baseline: Amanda Groves,
				<a href="https://www.enable.com/blog/volume-incentive-rebate-examples" target="_blank" rel="noopener"
					>"Volume Incentive Rebate Management and Examples"</a
				>, Enable, 2024. Enable sells rebate software.
			</li>
		</ul>

		<h3>What the sources say</h3>
		<p data-testid="sources-say">
			O'Brien's FTC paper treats an all-units threshold as a break in the schedule: one more dollar of buying moves every
			dollar of the period to the higher rate. At Galewick that break is worth {formatCents(jumpAt(2, PUBLISHED))} at
			{formatDollars(t2)} and {formatCents(jumpAt(3, PUBLISHED))} at {formatDollars(t3)}, which is why the cliff map marks
			who sits just below a threshold.
		</p>
		<p>
			Chen and Robinson find that a supplier does at least as well with the best incremental schedule as with the best
			all-unit one, and that the gap narrows as the number of breakpoints grows. They study optimal schedules, not this
			one. Galewick already runs its top tier incremental, where crossing {formatDollars(t4)} adds
			{formatCents(jumpAt(4, PUBLISHED))}; the page shows what switching the other two tiers would cost or save, and leaves
			the choice to the program owner.
		</p>
		<p>
			Groves, writing for Enable, describes growth rebates as paying for growth above a baseline. Galewick's growth bonus
			does that against the same quarter of 2024. Enable sells rebate software; no figure on this page depends on it.
		</p>
	</div>
</section>

<style>
	.method {
		border-top: 1px solid var(--ll-london-85);
		padding-top: var(--ll-space-xl);
	}
	h3 {
		font-family: var(--ll-serif);
		font-size: 18px;
		font-weight: 700;
		color: var(--ll-london-5);
		margin: var(--ll-space-lg) 0 var(--ll-space-xs);
	}
	p,
	li {
		font-size: 16px;
		line-height: 1.6;
		color: var(--ll-london-20);
	}
	.sources {
		padding-left: 20px;
	}
	.sources li {
		margin-bottom: var(--ll-space-sm);
	}
	a {
		color: var(--ll-london-20);
	}
	a:hover {
		color: var(--ll-chicago-20);
	}
	:focus-visible {
		outline: 2px solid var(--ll-london-5);
		outline-offset: 2px;
	}
</style>
