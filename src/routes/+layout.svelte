<script>
	// Lailara brand frame (vendored lailara-frame.css v1.6.0): header, main, dark footer.
	let { children } = $props();
</script>

<div class="lailara-page">
	<header class="lailara-header">
		<nav class="lailara-nav-inner" aria-label="Site">
			<a href="https://lailarallc.com" class="lailara-wordmark" target="_blank" rel="noopener">Lailara LLC</a>
			<span class="lailara-tool-name">
				<a href="/">Threshold Math</a> ·
				<a href="https://lailarallc.com/work/threshold-math" target="_blank" rel="noopener">Read the write-up</a>
			</span>
		</nav>
	</header>

	<main class="lailara-main">
		{@render children()}
	</main>

	<footer class="lailara-footer">
		<div class="lailara-footer-inner">
			<p>Built by <a href="https://lailarallc.com" target="_blank" rel="noopener">Lailara LLC</a>: data operations, data and process hygiene, and business intelligence.</p>
			<p class="lailara-footer-note">
				Galewick Climate Systems is an invented company, and its 20 distributors and their purchases are a
				synthetic dataset. The rebate arithmetic is real and matches the Payout Math and Reserve Math engines to
				the cent.
			</p>
		</div>
	</footer>
</div>

<style>
	.lailara-tool-name a {
		color: inherit;
		text-decoration: none;
	}
	.lailara-tool-name a + a {
		text-decoration: underline;
		text-underline-offset: 2px;
	}
	.lailara-tool-name a:hover {
		color: var(--ll-hk-25);
	}
</style>
