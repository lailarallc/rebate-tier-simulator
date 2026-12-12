<script>
	// View 2: the five rules a program owner can change. Every change goes through applyChange in
	// the page; this view only reports what the visitor did.
	import NumberControl from './NumberControl.svelte';
	import { BOUNDS, METHODS, PUBLISHED, parseRatePct } from '../engine/design.js';
	import { formatDollars, formatRate, notes as noteText } from '../copy.js';

	let { design, notes, copyStatus, onchange, onreset, oncopy } = $props();

	const dollarsField = (cents) => String(cents / 100);
	function dollarsFrom(text) {
		const t = text.replace(/[\s,$]/g, '');
		if (!/^\d{1,9}(\.\d{1,2})?$/.test(t)) return null;
		return Math.round(Number(t) * 100);
	}
	const rateField = (ppm) => formatRate(ppm).slice(0, -1);
	function rateFrom(text) {
		try {
			return parseRatePct(text.replace(/[\s%]/g, ''));
		} catch {
			return null; // reported to the visitor as a typing note by NumberControl
		}
	}
	const wholeFrom = (text) => (/^\d{1,3}$/.test(text.replace(/[\s%]/g, '')) ? Number(text.replace(/[\s%]/g, '')) : null);
	const methodWord = { retroactive: 'Retroactive', incremental: 'Incremental' };
	const methodHelp = {
		retroactive: 'The rate pays on every dollar of the quarter.',
		incremental: 'The rate pays only on dollars above the threshold.'
	};
</script>

<section class="panel" aria-labelledby="design-title">
	<h2 id="design-title" class="ll-section-title">The rules</h2>
	<p class="panel-lede">Every control starts at Galewick's published rule. The tick under each slider marks it.</p>

	{#each [2, 3, 4] as k (k)}
		<fieldset>
			<legend>Tier {k}</legend>
			<NumberControl
				id="t{k}"
				label="Tier {k} threshold, per quarter"
				value={design.thresholds[k - 2]}
				min={BOUNDS.threshold.min}
				max={BOUNDS.threshold.max}
				step={BOUNDS.threshold.step}
				published={PUBLISHED.thresholds[k - 2]}
				show={formatDollars}
				toField={dollarsField}
				fromField={dollarsFrom}
				invalidNote={noteText.typeDollars}
				note={notes[`threshold${k}`]}
				onchange={(v, commit) => onchange({ field: 'threshold', tier: k, value: v }, commit)}
			/>
			<NumberControl
				id="r{k}"
				label="Tier {k} rate"
				value={design.rates_ppm[k - 2]}
				min={BOUNDS.rate.min}
				max={BOUNDS.rate.max}
				step={BOUNDS.rate.step}
				published={PUBLISHED.rates_ppm[k - 2]}
				show={formatRate}
				toField={rateField}
				fromField={rateFrom}
				invalidNote={noteText.typePercent}
				note={notes[`rate${k}`]}
				onchange={(v, commit) => onchange({ field: 'rate', tier: k, value: v }, commit)}
			/>
			<div class="method" role="radiogroup" aria-labelledby="m{k}-label">
				<span id="m{k}-label" class="method-label">Tier {k} method</span>
				<div class="method-options">
					{#each METHODS as m (m)}
						<button
							type="button"
							role="radio"
							aria-checked={design.methods[k - 2] === m}
							class:selected={design.methods[k - 2] === m}
							onclick={() => onchange({ field: 'method', tier: k, value: m }, true)}
							>{methodWord[m]}{#if PUBLISHED.methods[k - 2] === m}{' '}<span class="pub-mark">(published)</span>{/if}</button
						>
					{/each}
				</div>
				<p class="method-help">{methodHelp[design.methods[k - 2]]}</p>
			</div>
		</fieldset>
	{/each}

	<fieldset>
		<legend>Growth bonus</legend>
		<NumberControl
			id="g"
			label="Growth bonus rate"
			value={design.growth_ppm}
			min={BOUNDS.growth.min}
			max={BOUNDS.growth.max}
			step={BOUNDS.growth.step}
			published={PUBLISHED.growth_ppm}
			show={formatRate}
			toField={rateField}
			fromField={rateFrom}
			invalidNote={noteText.typePercent}
			note={notes.growth}
			onchange={(v, commit) => onchange({ field: 'growth', value: v }, commit)}
		/>
		<NumberControl
			id="h"
			label="Growth hurdle, share of the same quarter of 2024"
			value={design.hurdle_pct}
			min={BOUNDS.hurdle.min}
			max={BOUNDS.hurdle.max}
			step={BOUNDS.hurdle.step}
			published={PUBLISHED.hurdle_pct}
			show={(v) => `${v}%`}
			toField={(v) => String(v)}
			fromField={wholeFrom}
			invalidNote={noteText.typeWhole}
			note={notes.hurdle}
			onchange={(v, commit) => onchange({ field: 'hurdle', value: v }, commit)}
		/>
	</fieldset>

	<div class="actions">
		<button type="button" class="primary" onclick={onreset}>Reset to published rules</button>
		<button type="button" class="secondary" onclick={oncopy}>Copy link</button>
		<span class="copy-status" role="status">{copyStatus}</span>
	</div>
</section>

<style>
	.panel-lede {
		font-size: 15px;
		color: var(--ll-london-35);
		margin: var(--ll-space-xs) 0 var(--ll-space-lg);
	}
	fieldset {
		border: 0;
		border-top: 1px solid var(--ll-london-85);
		margin: 0;
		padding: var(--ll-space-base) 0 var(--ll-space-xs);
		min-width: 0;
	}
	legend {
		font-family: var(--ll-serif);
		font-size: 18px;
		font-weight: 700;
		color: var(--ll-london-5);
		padding: 0 0 var(--ll-space-sm);
	}
	.method-label {
		display: block;
		font-size: 15px;
		font-weight: 600;
		color: var(--ll-london-20);
		margin-bottom: var(--ll-space-xs);
	}
	.method-options {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--ll-space-xs);
	}
	.method-options button {
		min-height: 44px;
		border: 1px solid var(--ll-london-85);
		border-radius: var(--ll-radius);
		background: var(--ll-canvas);
		color: var(--ll-london-20);
		font: 400 15px var(--ll-sans);
		cursor: pointer;
	}
	.method-options button.selected {
		background: var(--ll-chicago-20);
		border-color: var(--ll-chicago-20);
		color: var(--ll-paper);
		font-weight: 600;
	}
	.pub-mark {
		font-weight: 400;
		font-size: 13px;
	}
	.method-help {
		font-size: 13px;
		color: var(--ll-london-35);
		margin: var(--ll-space-xs) 0 var(--ll-space-base);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--ll-space-sm);
		border-top: 1px solid var(--ll-london-85);
		padding-top: var(--ll-space-base);
	}
	.actions button {
		min-height: 44px;
		padding: 0 var(--ll-space-base);
		border-radius: var(--ll-radius);
		font: 600 15px var(--ll-sans);
		cursor: pointer;
	}
	.primary {
		background: var(--ll-chicago-20);
		color: var(--ll-paper);
		border: 1px solid var(--ll-chicago-20);
	}
	.primary:hover {
		background: var(--ll-chicago-10);
	}
	.secondary {
		background: var(--ll-canvas);
		color: var(--ll-chicago-20);
		border: 1px solid var(--ll-chicago-20);
	}
	.copy-status {
		font-size: 14px;
		color: var(--ll-london-35);
	}
	:focus-visible {
		outline: 2px solid var(--ll-london-5);
		outline-offset: 2px;
	}
</style>
