<script>
	// View 1: what the current design pays, against the published rules. Figures from the engine.
	import { GAIN_LOSE_PROMPT, VERDICT_SENTENCE, annualUnanchored, changeLine, formatCents, formatDollars, gainLine, loseLine, methodLine, topTierLabel, topTierLine, unchangedLine, withinReachLine } from '../copy.js';
	import { PUBLISHED } from '../engine/design.js';

	let { result, design, reason, onexample } = $props();
	// The worked example: the Tier 2 line moved up by this much from the published rules.
	const EXAMPLE_STEP = 1_000_000;
	const moved = $derived(result.gainers + result.losers > 0);
	const state = $derived(result.deltaCents === 0 ? 'same' : result.deltaCents > 0 ? 'more' : 'less');
</script>

<section class="verdict" aria-labelledby="verdict-title" data-total-cents={result.totalCents} data-delta-cents={result.deltaCents}>
	<p class="eyebrow" id="verdict-title">What the program pays for 2025, all {result.distributors} distributors</p>
	{#if reason}<p class="reason" role="status">{reason}</p>{/if}
	<p class="ll-headline-number total" data-testid="total">{formatCents(result.totalCents)}</p>
	<p class="change change-{state}" data-testid="change">{changeLine(result.deltaCents)}</p>
	<p class="counted"><span class="tag">Counted</span> from each distributor's 2025 volume under the rules as they are set now.</p>
	<p class="counted">Galewick Climate Systems is an invented company, and its figures are a synthetic dataset.</p>
	{#if result.reset === 'annual'}<p class="annual-note" data-testid="annual-note">{annualUnanchored}</p>{/if}
	<div class="gainlose" aria-labelledby="gainlose-title">
		<h2 id="gainlose-title" class="gl-title">Who Gains, Who Loses, and What the Move Costs</h2>
		{#if moved}
			<dl class="figures three">
				<div>
					<dt>Paid more than under the published rules</dt>
					<dd data-testid="gain">{gainLine(result.gainers, result.gainCents)}</dd>
				</div>
				<div>
					<dt>Paid less</dt>
					<dd data-testid="lose">{loseLine(result.losers, result.lossCents)}</dd>
				</div>
				<div>
					<dt>Paid the same</dt>
					<dd data-testid="unchanged">{unchangedLine(result.unchanged, result.distributors)}</dd>
				</div>
			</dl>
			<p class="gl-note">
				The gains less the losses are the change in what the program pays.
				<a href="#members">See each distributor's change</a>.
			</p>
		{:else}
			<p class="gl-note" data-testid="gainlose-prompt">
				{GAIN_LOSE_PROMPT}
				<button type="button" class="example" onclick={() => onexample(PUBLISHED.thresholds[0] + EXAMPLE_STEP)}>
					Try it: raise the Tier 2 threshold by {formatDollars(EXAMPLE_STEP)}
				</button>
			</p>
		{/if}
	</div>
	<p class="sentence">{VERDICT_SENTENCE}</p>
	<dl class="figures">
		<div>
			<dt>Within reach of a threshold</dt>
			<dd data-testid="near">{withinReachLine(result.nearCliffDistributors, result.distributors)}</dd>
		</div>
		<div>
			<dt>{topTierLabel(result.reset)}</dt>
			<dd data-testid="top">{topTierLine(result.topTierDistributors, result.distributors)}</dd>
		</div>
		<div class="wide">
			<dt>How each tier pays</dt>
			<dd data-testid="methods">{methodLine(design.methods)}</dd>
		</div>
	</dl>
</section>

<style>
	.verdict {
		padding-bottom: var(--ll-space-lg);
	}
	.eyebrow {
		font-size: 14px;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--ll-hk-25);
		font-weight: 600;
		margin: 0 0 var(--ll-space-md);
	}
	.reason {
		font-size: 15px;
		color: var(--ll-red-30);
		background: var(--ll-red-95);
		padding: var(--ll-space-sm) var(--ll-space-md);
		border-radius: var(--ll-radius);
		max-width: var(--ll-content-measure);
	}
	.total {
		margin: 0;
		color: var(--ll-chicago-10);
		font-variant-numeric: tabular-nums;
	}
	.change {
		font-size: 18px;
		font-weight: 600;
		margin: var(--ll-space-xs) 0 var(--ll-space-md);
		color: var(--ll-london-20);
	}
	.counted {
		font-size: 14px;
		color: var(--ll-london-35);
		margin: 0 0 var(--ll-space-lg);
	}
	.tag {
		font-size: 12px;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--ll-hk-25);
		border: 1px solid var(--ll-hk-25);
		border-radius: var(--ll-radius);
		padding: 0 6px;
		margin-right: 6px;
	}
	.gainlose {
		background: var(--ll-chicago-95);
		border-left: 3px solid var(--ll-chicago-20);
		padding: var(--ll-space-base) var(--ll-space-lg);
		margin: 0 0 var(--ll-space-lg);
		max-width: var(--ll-body-max-width-wide);
		box-sizing: border-box;
	}
	.gl-title {
		font-family: var(--ll-serif);
		font-size: 20px;
		font-weight: 600;
		line-height: 1.3;
		color: var(--ll-chicago-10);
		margin: 0 0 var(--ll-space-sm);
	}
	.gl-note {
		font-size: 15px;
		line-height: 1.5;
		color: var(--ll-london-20);
		margin: var(--ll-space-sm) 0 0;
	}
	.gl-note a {
		color: var(--ll-chicago-20);
		text-underline-offset: 2px;
	}
	.example {
		display: inline-block;
		font-family: var(--ll-sans);
		font-size: 15px;
		font-weight: 600;
		color: var(--ll-paper);
		background: var(--ll-hk-25);
		border: 0;
		border-radius: var(--ll-radius);
		padding: 8px 14px;
		margin-top: var(--ll-space-sm);
		min-height: 44px;
		cursor: pointer;
	}
	.example:hover {
		background: var(--ll-hk-15);
	}
	.figures.three {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.three dd {
		font-size: 18px;
		font-variant-numeric: tabular-nums;
	}
	.sentence {
		font-size: 17px;
		line-height: 1.6;
		color: var(--ll-london-20);
		max-width: var(--ll-content-measure);
		margin: 0 0 var(--ll-space-lg);
	}
	.figures {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--ll-space-base) var(--ll-space-xl);
		margin: 0;
		max-width: var(--ll-body-max-width-wide);
	}
	.figures .wide {
		grid-column: 1 / -1;
	}
	dt {
		font-size: 14px;
		color: var(--ll-london-35);
	}
	dd {
		margin: 2px 0 0;
		font-family: var(--ll-serif);
		font-size: 24px;
		font-weight: 600;
		color: var(--ll-chicago-10);
	}
	.wide dd {
		font-family: var(--ll-sans);
		font-size: 17px;
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.figures,
		.figures.three {
			grid-template-columns: 1fr;
		}
		.gainlose {
			padding: var(--ll-space-md) var(--ll-space-base);
		}
		dd {
			font-size: 20px;
		}
	}
</style>
