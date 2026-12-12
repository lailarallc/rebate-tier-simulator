<script>
	// View 4: one quarter's volumes on an axis, thresholds as lines, distributors within reach marked.
	// Reach, tiers and jumps come from the engine; this view only places them.
	import { jumpAt } from '../engine/payout.js';
	import { formatCents, formatCompact, formatDollars } from '../copy.js';

	let { result, design, quarter, onquarter } = $props();
	// Annual reset (U10): one period, the year, against annual thresholds; no quarter to pick.
	const annual = $derived(result.reset === 'annual');
	const when = $derived(annual ? 'in 2025' : `in Q${quarter}`);

	let width = $state(640);
	const ROW = 26;
	const TOP = 52;
	const BOTTOM = 30;
	const LEFT = 8;
	const RIGHT = 60;
	// The axis ends on a multiple of fifty thousand dollars.
	const AXIS_STEP = 5_000_000;

	// The axis spans every quarter, so switching quarter never rescales; it grows only when a
	// threshold is dragged past the largest volume.
	const allMax = $derived(Math.max(...result.members.flatMap((m) => (m.year ? [m.year.volume] : m.quarters.map((q) => q.volume)))));
	const axisMax = $derived(Math.ceil((Math.max(allMax, design.thresholds[2]) * 1.06) / AXIS_STEP) * AXIS_STEP);
	const plotW = $derived(Math.max(120, width - LEFT - RIGHT));
	const x = (v) => LEFT + (Math.max(0, v) / axisMax) * plotW;

	const rows = $derived(
		result.members
			.map((m) => ({ id: m.id, name: m.name, ...(m.year ?? m.quarters[quarter - 1]) }))
			.sort((a, b) => b.volume - a.volume || a.name.localeCompare(b.name))
	);
	const height = $derived(TOP + rows.length * ROW + BOTTOM);
	const inReach = $derived(rows.filter((r) => r.nearCliff));
	const ticks = $derived.by(() => {
		const out = [];
		for (let v = 0; v <= axisMax; v += tickStep) out.push(v);
		return out;
	});
	const jumps = $derived([2, 3, 4].map((k) => ({ k, cents: jumpAt(k, design) })));
	const labelAnchor = (px) => (px > width / 2 ? 'end' : 'start');
	const labelDx = (px) => (px > width / 2 ? -4 : 4);
	// The axis steps grow with annual volumes so the tick labels stay apart.
	const tickStep = $derived((width < 480 ? 2 : 1) * (annual ? 40_000_000 : 10_000_000));
	// Each mark carries its own label: name and volume, on whichever side of the mark has room.
	// On a narrow chart a full name may fit on neither side; the first word is unique among the
	// 20 distributors, and the full name is in the table and the list below.
	const CHAR = 7;
	function placeLabel(px, r) {
		for (const text of [`${r.name} ${formatCompact(r.volume)}`, `${r.name.split(' ')[0]} ${formatCompact(r.volume)}`]) {
			const w = text.length * CHAR;
			if (px + 10 + w <= width) return { text, x: px + 10, anchor: 'start' };
			if (px - 10 - w >= 0) return { text, x: px - 10, anchor: 'end' };
		}
		return { text: formatCompact(r.volume), x: px > width / 2 ? px - 10 : px + 10, anchor: px > width / 2 ? 'end' : 'start' };
	}
</script>

<section class="cliff" id="cliff-map" aria-labelledby="cliff-title">
	<h2 id="cliff-title" class="ll-section-title">Who sits just short of a threshold</h2>
	<p class="lede">
		{annual ? 'The whole year at once, since tiers reset once a year in this design.' : 'One quarter at a time, since tiers reset every quarter.'}
		A distributor is within reach when its volume is at least 90% of a threshold and below it. Drag a threshold and the marks move.
	</p>

	{#if !annual}
	<div class="quarters" role="radiogroup" aria-label="Quarter shown in the cliff map">
		{#each [1, 2, 3, 4] as q (q)}
			<button type="button" role="radio" aria-checked={quarter === q} class:selected={quarter === q} onclick={() => onquarter(q)}
				>Q{q}</button
			>
		{/each}
	</div>
	{/if}

	<p class="count" data-testid="map-count" data-count={inReach.length}>
		<strong>{inReach.length} of {rows.length}</strong> distributors within reach of a threshold {when}
	</p>

	<div class="plot" bind:clientWidth={width}>
		<svg {width} {height} viewBox="0 0 {width} {height}" role="img" aria-labelledby="map-svg-title map-svg-desc">
			<title id="map-svg-title">{annual ? '2025' : `Q${quarter}`} qualifying volume by distributor, with tier thresholds</title>
			<desc id="map-svg-desc"
				>{inReach.length} of {rows.length} distributors are within reach of a threshold {when}. The list below the
				chart names them.</desc
			>
			{#each design.thresholds as t, i (i)}
				<rect class="band" x={x(t * 0.9)} y={TOP - 4} width={Math.max(0, x(t) - x(t * 0.9))} height={rows.length * ROW + 4} />
			{/each}
			{#each rows as r, i (r.id)}
				<line class="grid" x1={LEFT} x2={LEFT + plotW} y1={TOP + (i + 1) * ROW} y2={TOP + (i + 1) * ROW} />
			{/each}
			{#each design.thresholds as t, i (i)}
				{@const px = x(t)}
				<line class="threshold" x1={px} x2={px} y1={10 + i * 14} y2={TOP + rows.length * ROW} data-threshold={t} />
				<text class="threshold-label" x={px + labelDx(px)} y={20 + i * 14} text-anchor={labelAnchor(px)}
					>Tier {i + 2} at {formatCompact(t)}</text
				>
			{/each}
			{#each rows as r, i (r.id)}
				{@const px = x(r.volume)}
				{@const cy = TOP + i * ROW + 13}
				{@const label = placeLabel(px, r)}
				<g class="row" data-id={r.id} data-near={r.nearCliff}>
					{#if r.nearCliff}
						<path class="mark near" d="M {px} {cy - 7} L {px + 7} {cy} L {px} {cy + 7} L {px - 7} {cy} Z" />
					{:else}
						<circle class="mark" cx={px} cy={cy} r="5" />
					{/if}
					<text class="value" x={label.x} y={cy + 4} text-anchor={label.anchor}>{label.text}</text>
				</g>
			{/each}
			{#each ticks as v (v)}
				<text class="tick" x={x(v)} y={TOP + rows.length * ROW + 20} text-anchor="middle">{formatCompact(v)}</text>
			{/each}
		</svg>
	</div>
	<p class="legend">
		<span class="key"><svg width="14" height="14" aria-hidden="true"><path class="mark near" d="M 7 0 L 14 7 L 7 14 L 0 7 Z" /></svg> within reach</span>
		<span class="key"><svg width="14" height="14" aria-hidden="true"><circle class="mark" cx="7" cy="7" r="5" /></svg> not within reach</span>
		<span class="key"><svg width="14" height="14" aria-hidden="true"><rect class="band" width="14" height="14" /></svg> 90% to 100% of a threshold</span>
	</p>

	<h3 class="list-title">Within reach {when}</h3>
	{#if inReach.length === 0}
		<p class="none">No distributor is within reach of a threshold {when}.</p>
	{:else}
		<ul class="reach-list">
			{#each inReach as r (r.id)}
				<li>
					{r.name}: {formatCents(r.volume)}, {formatCents(r.reach.shortfall)} short of Tier {r.reach.tier} at {formatDollars(
						r.reach.threshold
					)}
				</li>
			{/each}
		</ul>
	{/if}

	<p class="jumps" data-testid="jumps">
		What crossing a threshold adds to that {annual ? 'year' : 'quarter'}'s tier payout under this design:
		{#each jumps as j, i (j.k)}Tier {j.k} {formatCents(j.cents)}{i < 2 ? ', ' : '.'}{/each}
	</p>
	<p class="footnote">
		Source: Galewick 2025 qualifying volume by distributor and quarter, netted under rule B3 as Payout Math nets it. Volumes are fixed: a
		new design changes what is paid, not what was bought.
	</p>
</section>

<style>
	/* Off-screen while the controls are dragged on a phone: skip its rendering until scrolled to. */
	.cliff {
		content-visibility: auto;
		contain-intrinsic-size: auto 900px;
	}
	.lede {
		font-size: 15px;
		color: var(--ll-london-35);
		max-width: var(--ll-content-measure);
	}
	.quarters {
		display: flex;
		gap: var(--ll-space-xs);
		margin: var(--ll-space-base) 0 var(--ll-space-sm);
	}
	.quarters button {
		min-height: 44px;
		min-width: 52px;
		border: 1px solid var(--ll-london-85);
		border-radius: var(--ll-radius);
		background: var(--ll-canvas);
		color: var(--ll-london-20);
		font: 400 15px var(--ll-sans);
		cursor: pointer;
	}
	.quarters button.selected {
		background: var(--ll-chicago-20);
		border-color: var(--ll-chicago-20);
		color: var(--ll-paper);
		font-weight: 600;
	}
	.count {
		font-size: 16px;
		color: var(--ll-london-20);
	}
	.plot {
		width: 100%;
		overflow: hidden;
	}
	svg {
		display: block;
		font-family: var(--ll-sans);
	}
	.band {
		fill: var(--ll-sg-95);
	}
	.grid {
		stroke: var(--ll-london-90);
		stroke-width: 1;
	}
	.threshold {
		stroke: var(--ll-red-42);
		stroke-width: 1.5;
	}
	.threshold-label {
		font-size: 12px;
		fill: var(--ll-red-42);
	}
	.mark {
		fill: var(--ll-chicago-20);
	}
	.mark.near {
		fill: var(--ll-tokyo-40);
	}
	.value {
		font-size: 12px;
		fill: var(--ll-london-20);
		paint-order: stroke;
		stroke: var(--ll-canvas);
		stroke-width: 3px;
	}
	.tick {
		font-size: 12px;
		fill: var(--ll-london-35);
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ll-space-xs) var(--ll-space-base);
		font-size: 13px;
		color: var(--ll-london-35);
	}
	.key {
		display: inline-flex;
		align-items: center;
		gap: var(--ll-space-xs);
	}
	.list-title {
		font-family: var(--ll-serif);
		font-size: 18px;
		margin: var(--ll-space-lg) 0 var(--ll-space-xs);
	}
	.reach-list {
		margin: 0;
		padding-left: 20px;
		font-size: 15px;
		color: var(--ll-london-20);
	}
	.none,
	.jumps {
		font-size: 15px;
		color: var(--ll-london-20);
		max-width: var(--ll-content-measure);
	}
	.footnote {
		font-size: 13px;
		font-style: italic;
		color: var(--ll-london-35);
		max-width: var(--ll-content-measure);
	}
	:focus-visible {
		outline: 2px solid var(--ll-london-5);
		outline-offset: 2px;
	}
</style>
