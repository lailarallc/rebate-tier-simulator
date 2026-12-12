<script>
	// Lailara brand frame (vendored lailara-frame.css v1.5.1): header, main, dark footer.
	let { children } = $props();
</script>

<div class="lailara-page">
	<header class="lailara-header">
		<nav class="lailara-nav-inner" aria-label="Site">
			<a href="https://lailarallc.com" class="lailara-wordmark" target="_blank" rel="noopener">Lailara LLC</a>
			<span class="lailara-tool-name">Threshold Math</span>
		</nav>
	</header>

	<main class="lailara-main">
		{@render children()}
	</main>

	<footer class="lailara-footer">
		<div class="lailara-footer-inner">
			<p>Built by <a href="https://lailarallc.com" target="_blank" rel="noopener">Lailara LLC</a>: data hygiene and process hygiene.</p>
			<p class="lailara-footer-note">
				Galewick and its 20 distributors are invented, built from realistic test data. Not a client. The rebate
				arithmetic is real and matches the Payout Math and Reserve Math engines to the cent.
			</p>
		</div>
	</footer>
</div>
