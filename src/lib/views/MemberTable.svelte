<script>
	// View 3: each distributor under the published rules and under this design. Rows come from the
	// engine's verdict; the view only picks the scope (full year or one quarter) and the order.
	import { formatCents, formatSignedCents } from '../copy.js';

	let { result, scope, onscope } = $props();
	let sortBy = $state('change');

	const scopes = [
		['year', 'Full year'],
		[1, 'Q1'],
		[2, 'Q2'],
		[3, 'Q3'],
		[4, 'Q4']
	];

	const rows = $derived.by(() => {
		const list = result.members.map((m) => {
			if (scope === 'year') {
				return {
					id: m.id,
					name: m.name,
					volume: m.publishedQuarters.reduce((s, q) => s + q.volume, 0),
					tierPublished: m.publishedQuarters.map((q) => q.tier).join(', '),
					tierNow: m.year ? String(m.year.tier) : m.quarters.map((q) => q.tier).join(', '),
					published: m.publishedTotalCents,
					now: m.totalCents,
					delta: m.deltaCents
				};
			}
			const q = m.quarters[scope - 1];
			const p = m.publishedQuarters[scope - 1];
			return {
				id: m.id,
				name: m.name,
				volume: q.volume,
				tierPublished: String(p.tier),
				tierNow: String(q.tier),
				published: p.payout,
				now: q.payout,
				delta: q.payout - p.payout
			};
		});
		const byName = (a, b) => a.name.localeCompare(b.name);
		const order = {
			change: (a, b) => Math.abs(b.delta) - Math.abs(a.delta) || byName(a, b),
			name: byName,
			now: (a, b) => b.now - a.now || byName(a, b),
			volume: (a, b) => b.volume - a.volume || byName(a, b)
		};
		return list.sort(order[sortBy]);
	});
	const annual = $derived(result.reset === 'annual');
	const tierHead = $derived(scope === 'year' ? 'Tier by quarter' : 'Tier');
	const tierHeadNow = $derived(annual ? 'Tier for the year' : tierHead);
	const scopeWord = $derived(scope === 'year' ? 'for 2025' : `in Q${scope}`);
</script>

<section class="members" id="members" aria-labelledby="members-title">
	<h2 id="members-title" class="ll-section-title">Who gets what</h2>
	<p class="lede">Each distributor's qualifying volume, tier and payout {scopeWord}, under the published rules and under this design.</p>

	<div class="controls">
		{#if !annual}
		<div class="scope" role="radiogroup" aria-label="Period shown in the table and the cliff map">
			{#each scopes as [value, label] (value)}
				<button type="button" role="radio" aria-checked={scope === value} class:selected={scope === value} onclick={() => onscope(value)}
					>{label}</button
				>
			{/each}
		</div>
		{/if}
		<label class="sort">
			<span>Sort</span>
			<select bind:value={sortBy}>
				<option value="change">Largest change first</option>
				<option value="now">Largest payout, this design</option>
				<option value="volume">Largest volume</option>
				<option value="name">Name</option>
			</select>
		</label>
	</div>

	<!-- Explicit roles: the 640px stacked layout sets display: block, which drops table semantics. -->
	<table role="table">
		<caption class="visually-hidden">Payout by distributor {scopeWord}</caption>
		<thead role="rowgroup">
			<tr role="row">
				<th role="columnheader" scope="col" class="text">Distributor</th>
				<th role="columnheader" scope="col" class="num">Volume</th>
				<th role="columnheader" scope="col" class="num">{tierHead}, published</th>
				<th role="columnheader" scope="col" class="num">{tierHeadNow}, this design</th>
				<th role="columnheader" scope="col" class="num">Payout, published</th>
				<th role="columnheader" scope="col" class="num">Payout, this design</th>
				<th role="columnheader" scope="col" class="num">Change</th>
			</tr>
		</thead>
		<tbody role="rowgroup">
			{#each rows as r (r.id)}
				<tr role="row" data-delta-cents={r.delta}>
					<th role="rowheader" scope="row" class="text" data-label="Distributor">{r.name}</th>
					<td role="cell" class="num" data-label="Volume">{formatCents(r.volume)}</td>
					<td role="cell" class="num" data-label="{tierHead}, published">{r.tierPublished}</td>
					<td role="cell" class="num" data-label="{tierHeadNow}, this design">{r.tierNow}</td>
					<td role="cell" class="num" data-label="Payout, published">{formatCents(r.published)}</td>
					<td role="cell" class="num" data-label="Payout, this design">{formatCents(r.now)}</td>
					<td role="cell" class="num" class:moved={r.delta !== 0} data-label="Change">{formatSignedCents(r.delta)}</td>
				</tr>
			{/each}
		</tbody>
	</table>
	<p class="footnote">
		Volume is qualifying equipment purchases less returns in the period (rule B3). Tier 1 pays nothing. A distributor
		that changes tier mid-year shows each quarter's tier in order.
	</p>
</section>

<style>
	/* Off-screen while the controls are dragged on a phone: skip its rendering until scrolled to. */
	.members {
		content-visibility: auto;
		contain-intrinsic-size: auto 900px;
	}
	.lede {
		font-size: 15px;
		color: var(--ll-london-35);
		max-width: var(--ll-content-measure);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: var(--ll-space-sm);
		margin: var(--ll-space-base) 0;
	}
	.scope {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ll-space-xs);
	}
	.scope button {
		min-height: 44px;
		min-width: 52px;
		padding: 0 var(--ll-space-md);
		border: 1px solid var(--ll-london-85);
		border-radius: var(--ll-radius);
		background: var(--ll-canvas);
		color: var(--ll-london-20);
		font: 400 15px var(--ll-sans);
		cursor: pointer;
	}
	.scope button.selected {
		background: var(--ll-chicago-20);
		border-color: var(--ll-chicago-20);
		color: var(--ll-paper);
		font-weight: 600;
	}
	.sort {
		display: flex;
		align-items: center;
		gap: var(--ll-space-sm);
		font-size: 15px;
		color: var(--ll-london-20);
	}
	select {
		min-height: 44px;
		border: 1px solid var(--ll-london-85);
		border-radius: var(--ll-radius);
		background: var(--ll-paper);
		font: 400 15px var(--ll-sans);
		color: var(--ll-london-20);
		padding: 0 var(--ll-space-sm);
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	th,
	td {
		padding: 6px var(--ll-space-sm);
		border-bottom: 1px solid var(--ll-london-85);
		vertical-align: top;
	}
	thead th {
		font-weight: 600;
		color: var(--ll-london-35);
		font-size: 13px;
		border-bottom: 1px solid var(--ll-london-40);
	}
	tbody th {
		font-weight: 600;
		color: var(--ll-london-20);
	}
	.text {
		text-align: left;
	}
	.num {
		text-align: right;
	}
	.moved {
		font-weight: 600;
		color: var(--ll-london-5);
	}
	.footnote {
		font-size: 13px;
		font-style: italic;
		color: var(--ll-london-35);
		max-width: var(--ll-content-measure);
	}
	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}
	:focus-visible {
		outline: 2px solid var(--ll-london-5);
		outline-offset: 2px;
	}
	@media (max-width: 640px) {
		thead {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
		table,
		tbody,
		tr,
		th,
		td {
			display: block;
		}
		tr {
			border-bottom: 1px solid var(--ll-london-40);
			padding: var(--ll-space-sm) 0;
		}
		tbody th {
			border: 0;
			padding: 0 0 var(--ll-space-xs);
			font-size: 16px;
		}
		td {
			display: flex;
			justify-content: space-between;
			gap: var(--ll-space-sm);
			border: 0;
			padding: 2px 0;
		}
		td::before {
			content: attr(data-label);
			color: var(--ll-london-35);
			text-align: left;
			font-weight: 400;
		}
	}
</style>
