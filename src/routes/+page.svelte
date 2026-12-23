<script>
	// One page, five views (RULES section 9). The design lives in the URL; every figure comes from
	// the engine on the bundled volumes.
	import { onMount } from 'svelte';
	import volumes from '$lib/data/volumes.json';
	import { PUBLISHED, clonePublished } from '$lib/engine/design.js';
	import { scoreDesign, verdict } from '$lib/engine/payout.js';
	import { applyChange } from '$lib/state/clamp.js';
	import { createUrlWriter, decodeDesign, encodeDesign } from '$lib/state/url.js';
	import { INTRO, compactVerdict, formatCents } from '$lib/copy.js';
	import Verdict from '$lib/views/Verdict.svelte';
	import DesignPanel from '$lib/views/DesignPanel.svelte';
	import MemberTable from '$lib/views/MemberTable.svelte';
	import CliffMap from '$lib/views/CliffMap.svelte';
	import Method from '$lib/views/Method.svelte';

	const parityCents = scoreDesign(PUBLISHED, volumes).total;

	let design = $state.raw(clonePublished());
	let reason = $state(null);
	let notes = $state.raw({});
	let scope = $state('year');
	let mapQuarter = $state(1);
	let copyStatus = $state('');
	let announced = $state('');
	let barVisible = $state(false);
	let verdictEl = $state();

	const result = $derived(verdict(design, volumes));

	let writer = null;
	let announceTimer = null;

	onMount(() => {
		writer = createUrlWriter({ history, location });
		const decoded = decodeDesign(location.search);
		design = decoded.design;
		reason = decoded.reason;
		if (decoded.reason) {
			// The unreadable query is replaced, so a copied link reopens what is on screen.
			writer.write(design);
			writer.flush();
		}
		const io = new IntersectionObserver(([entry]) => {
			barVisible = !entry.isIntersecting && entry.boundingClientRect.top < 0;
		});
		io.observe(verdictEl);
		return () => io.disconnect();
	});

	function announce() {
		clearTimeout(announceTimer);
		announceTimer = setTimeout(() => (announced = compactVerdict(result)), 600);
	}

	function change(c, commit) {
		const key = c.field === 'threshold' || c.field === 'rate' ? `${c.field}${c.tier}` : c.field;
		const next = applyChange(design, c);
		design = next.design;
		// A period switch changes every threshold's range, so earlier threshold notes no longer apply.
		notes = c.field === 'reset' ? { reset: next.note } : { ...notes, [key]: next.note };
		// Annual reset has no quarters to show.
		if (design.reset === 'annual') scope = 'year';
		copyStatus = '';
		writer?.write(design);
		if (commit) writer?.flush();
		announce();
	}

	function reset() {
		design = clonePublished();
		notes = {};
		reason = null;
		copyStatus = '';
		writer?.write(design);
		writer?.flush();
		announce();
	}

	async function copyLink() {
		writer?.flush();
		try {
			// Built from the design, not location.href: a throttled address-bar write can lag the screen.
			const query = encodeDesign(design);
			await navigator.clipboard.writeText(`${location.origin}${location.pathname}${query ? `?${query}` : ''}`);
			copyStatus = 'Link copied.';
		} catch {
			// Clipboard refused (permissions or an insecure context): the address bar holds the same link.
			copyStatus = 'Copy failed. The link in the address bar opens this design.';
		}
	}

	function setScope(s) {
		scope = s;
		if (s !== 'year') mapQuarter = s;
	}
	function setQuarter(q) {
		mapQuarter = q;
		if (scope !== 'year') scope = q;
	}
</script>

<!-- Not .lailara-container: its 640px rule sets overflow-x: hidden, which breaks the sticky verdict bar. -->
<div class="page">
	<header class="intro ll-column">
		<h1 class="title">Threshold Math</h1>
		<p class="intro-text">{INTRO}</p>
		<p class="intro-text mine">
			I wrote the arithmetic behind this page to match Payout Math and Reserve Math to the cent. Move one rule and
			the page counts who is paid more, who is paid less, and what the move costs. Galewick Climate Systems is an
			invented company, and its figures are a synthetic dataset.
		</p>
	</header>

	<div bind:this={verdictEl}>
		<Verdict {result} {design} {reason} onexample={(value) => change({ field: 'threshold', tier: 2, value }, true)} />
	</div>

	<div class="bar" class:shown={barVisible} aria-hidden={!barVisible}>
		<p>{compactVerdict(result)}</p>
	</div>

	<nav class="jump" aria-label="On this page">
		<a href="#design-title">The rules</a>
		<a href="#members">Who gets what</a>
		<a href="#cliff-map">Who sits just short</a>
		<a href="#method">Method and limits</a>
		<a href="#check">Check it</a>
	</nav>

	<div class="work">
		<div class="panel-col">
			<DesignPanel {design} {notes} {copyStatus} onchange={change} onreset={reset} oncopy={copyLink} />
		</div>
		<div class="views-col">
			<MemberTable {result} {scope} onscope={setScope} />
			<CliffMap {result} {design} quarter={mapQuarter} onquarter={setQuarter} />
		</div>
	</div>

	<Method {parityCents} />

	<section class="check ll-column" id="check" aria-labelledby="check-title">
		<h2 id="check-title" class="ll-section-title">How to Check These Figures</h2>
		<ol>
			<li>
				<strong>Start from the published rules.</strong> Press Reset. The page should pay {formatCents(parityCents)},
				the figure Payout Math and Reserve Math both reach for the distributor rebate.
			</li>
			<li>
				<strong>Work one distributor by hand.</strong> In <a href="#members">Who Gets What</a>, take a volume and its
				tier, and apply the rate from <a href="#design-title">The Rules</a>. A retroactive tier pays its rate on the
				whole quarter. Your answer should match the payout to the cent.
			</li>
			<li>
				<strong>Add up a move.</strong> Change one threshold. The gains less the losses at the top of the page
				should equal the change in what the program pays, and the Change column should add up to the same figure.
			</li>
			<li>
				<strong>Take the code.</strong> The arithmetic, the volumes and the tests are in the
				<a href="https://github.com/lailarallc/rebate-tier-simulator" target="_blank" rel="noopener">public repository</a>.
				Every figure on this page is counted, not estimated, so none carries a range.
			</li>
		</ol>
		<p><a href="https://lailarallc.com/work/threshold-math" target="_blank" rel="noopener">Read the write-up</a></p>
	</section>

	<p class="visually-hidden" aria-live="polite">{announced}</p>
</div>

<style>
	.page {
		max-width: var(--ll-max-width);
		margin: 0 auto;
		padding: var(--ll-space-xl) 24px var(--ll-space-2xl);
		box-sizing: border-box;
		width: 100%;
	}
	.title {
		font-family: var(--ll-serif);
		font-size: 44px;
		font-weight: 600;
		letter-spacing: -0.01em;
		line-height: 1.1;
		color: var(--ll-chicago-10);
		margin: 0 0 var(--ll-space-sm);
	}
	.intro-text {
		font-size: 17px;
		line-height: 1.6;
		color: var(--ll-london-20);
		margin: 0 0 var(--ll-space-xl);
	}
	.intro-text.mine {
		margin-top: calc(-1 * var(--ll-space-base));
	}
	.check {
		margin-top: var(--ll-space-3xl);
		font-size: 17px;
		line-height: 1.6;
		color: var(--ll-london-20);
	}
	.check ol {
		padding-left: 22px;
	}
	.check li {
		margin-bottom: var(--ll-space-md);
	}
	.check a,
	.jump a {
		color: var(--ll-chicago-20);
		text-underline-offset: 2px;
	}
	.bar {
		position: sticky;
		top: var(--ll-nav-height);
		z-index: 40;
		margin: 0 -24px;
		padding: 0 24px;
		background: var(--ll-canvas);
		border-bottom: 1px solid var(--ll-london-85);
		visibility: hidden;
		height: 0;
		overflow: hidden;
	}
	.bar.shown {
		visibility: visible;
		height: auto;
		max-height: 56px;
	}
	.bar p {
		margin: 0;
		padding: 8px 0;
		font-size: 15px;
		font-weight: 600;
		line-height: 1.3;
		color: var(--ll-london-5);
		font-variant-numeric: tabular-nums;
	}
	.jump {
		display: flex;
		flex-wrap: wrap;
		gap: var(--ll-space-xs) var(--ll-space-lg);
		border-top: 1px solid var(--ll-london-85);
		border-bottom: 1px solid var(--ll-london-85);
		padding: var(--ll-space-sm) 0;
		margin-bottom: var(--ll-space-xl);
	}
	.jump a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-size: 15px;
	}
	.jump a:hover {
		color: var(--ll-chicago-10);
	}
	.work {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--ll-space-2xl);
		margin-bottom: var(--ll-space-3xl);
	}
	.views-col {
		display: grid;
		/* minmax(0, 1fr): the chart's measured width must never set the column's width. */
		grid-template-columns: minmax(0, 1fr);
		gap: var(--ll-space-2xl);
		min-width: 0;
	}
	@media (min-width: 960px) {
		.work {
			grid-template-columns: 360px minmax(0, 1fr);
			gap: var(--ll-space-xl);
			align-items: start;
		}
		.panel-col {
			position: sticky;
			top: calc(var(--ll-nav-height) + 48px);
			max-height: calc(100vh - var(--ll-nav-height) - 64px);
			overflow-y: auto;
			padding-right: var(--ll-space-sm);
		}
	}
	@media (max-width: 640px) {
		.page {
			padding: var(--ll-space-xl) 16px;
		}
		.title {
			font-size: 30px;
		}
		.bar {
			margin: 0 -16px;
			padding: 0 16px;
		}
		.bar p {
			font-size: 14px;
		}
	}
	:global(html) {
		scroll-padding-top: calc(var(--ll-nav-height) + 64px);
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
</style>
