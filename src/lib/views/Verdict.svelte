<script>
	// View 1: what the current design pays, against the published rules. Figures from the engine.
	import { VERDICT_SENTENCE, annualUnanchored, changeLine, formatCents, methodLine, topTierLabel, topTierLine, withinReachLine } from '../copy.js';

	let { result, design, reason } = $props();
	const state = $derived(result.deltaCents === 0 ? 'same' : result.deltaCents > 0 ? 'more' : 'less');
</script>

<section class="verdict" aria-labelledby="verdict-title" data-total-cents={result.totalCents} data-delta-cents={result.deltaCents}>
	<p class="eyebrow" id="verdict-title">What the program pays for 2025, all {result.distributors} distributors</p>
	{#if reason}<p class="reason" role="status">{reason}</p>{/if}
	<p class="ll-headline-number total" data-testid="total">{formatCents(result.totalCents)}</p>
	<p class="change change-{state}" data-testid="change">{changeLine(result.deltaCents)}</p>
	{#if result.reset === 'annual'}<p class="annual-note" data-testid="annual-note">{annualUnanchored}</p>{/if}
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
		color: var(--ll-red-42);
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
		color: var(--ll-london-5);
		font-variant-numeric: tabular-nums;
	}
	.change {
		font-size: 18px;
		font-weight: 600;
		margin: var(--ll-space-xs) 0 var(--ll-space-md);
		color: var(--ll-london-20);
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
		font-weight: 700;
		color: var(--ll-london-5);
	}
	.wide dd {
		font-family: var(--ll-sans);
		font-size: 17px;
		font-weight: 600;
	}
	@media (max-width: 640px) {
		.figures {
			grid-template-columns: 1fr;
		}
		dd {
			font-size: 20px;
		}
	}
</style>
