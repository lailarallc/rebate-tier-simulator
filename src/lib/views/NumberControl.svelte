<script>
	// One numeric rule control (RULES section 3): range, minus and plus steppers, typed entry, the
	// published value as a tick, and one line when the value was held back. Values are engine units.
	let { id, label, value, min, max, step, published, publishedLabel = 'Published', show, toField, fromField, invalidNote, note, onchange } = $props();

	let typed = $state(null); // text being typed, or null when the field mirrors the value
	let typeError = $state(null);

	const frac = (v) => (v - min) / (max - min);
	const fieldText = $derived(typed ?? toField(value));

	// A typed-entry error describes text that is gone once the value changes by slider, stepper or reset.
	$effect(() => {
		value;
		typeError = null;
	});

	function commitTyped() {
		if (typed === null) return;
		const units = fromField(typed);
		typed = null;
		if (units === null) {
			typeError = invalidNote;
			return;
		}
		typeError = null;
		onchange(units, true);
	}
</script>

<div class="control">
	<div class="control-head">
		<label for="{id}-range">{label}</label>
		<span class="control-value" aria-hidden="true">{show(value)}</span>
	</div>
	<div class="control-row">
		<button
			type="button"
			class="stepper"
			aria-label="Lower {label.toLowerCase()} by one step"
			disabled={value <= min}
			onclick={() => onchange(value - step, true)}>−</button
		>
		<div class="track">
			<input
				id="{id}-range"
				type="range"
				{min}
				{max}
				{step}
				{value}
				aria-valuetext={show(value)}
				oninput={(e) => onchange(Number(e.currentTarget.value), false)}
				onchange={(e) => onchange(Number(e.currentTarget.value), true)}
			/>
			<span class="tick" style="left: calc(14px + (100% - 28px) * {frac(published)})" aria-hidden="true"></span>
		</div>
		<button
			type="button"
			class="stepper"
			aria-label="Raise {label.toLowerCase()} by one step"
			disabled={value >= max}
			onclick={() => onchange(value + step, true)}>+</button
		>
		<input
			class="typed"
			type="text"
			inputmode="decimal"
			aria-label="{label}, typed"
			value={fieldText}
			oninput={(e) => (typed = e.currentTarget.value)}
			onchange={commitTyped}
			onkeydown={(e) => e.key === 'Enter' && commitTyped()}
		/>
	</div>
	<p class="control-foot">
		<span class="published">{publishedLabel}: {show(published)}</span>
		{#if typeError || note}<span class="note" role="status">{typeError ?? note}</span>{/if}
	</p>
</div>

<style>
	.control {
		margin: 0 0 var(--ll-space-base);
	}
	.control-head {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: var(--ll-space-sm);
	}
	label {
		font-size: 15px;
		font-weight: 600;
		color: var(--ll-london-20);
	}
	.control-value {
		font-family: var(--ll-serif);
		font-size: 20px;
		font-weight: 600;
		color: var(--ll-chicago-10);
		font-variant-numeric: tabular-nums;
	}
	.control-row {
		display: grid;
		grid-template-columns: 44px minmax(0, 1fr) 44px 92px;
		align-items: center;
		gap: var(--ll-space-xs);
	}
	.stepper {
		width: 44px;
		height: 44px;
		border: 1px solid var(--ll-london-85);
		border-radius: var(--ll-radius);
		background: var(--ll-canvas);
		color: var(--ll-london-5);
		font: 600 20px/1 var(--ll-sans);
		cursor: pointer;
	}
	.stepper:disabled {
		color: var(--ll-london-70);
		cursor: default;
	}
	.track {
		position: relative;
		height: 44px;
	}
	input[type='range'] {
		appearance: none;
		-webkit-appearance: none;
		width: 100%;
		height: 44px;
		margin: 0;
		background: transparent;
		cursor: pointer;
		position: relative;
		z-index: 1;
	}
	input[type='range']::-webkit-slider-runnable-track {
		height: 4px;
		background: var(--ll-london-85);
		border-radius: var(--ll-radius);
	}
	input[type='range']::-moz-range-track {
		height: 4px;
		background: var(--ll-london-85);
		border-radius: var(--ll-radius);
	}
	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 28px;
		height: 28px;
		margin-top: -12px;
		border-radius: 50%;
		background: var(--ll-chicago-20);
		border: 2px solid var(--ll-canvas);
	}
	input[type='range']::-moz-range-thumb {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: var(--ll-chicago-20);
		border: 2px solid var(--ll-canvas);
	}
	.tick {
		position: absolute;
		top: 30px;
		width: 2px;
		height: 10px;
		margin-left: -1px;
		background: var(--ll-london-40);
	}
	.typed {
		width: 100%;
		height: 44px;
		box-sizing: border-box;
		padding: 0 var(--ll-space-sm);
		border: 1px solid var(--ll-london-85);
		border-radius: var(--ll-radius);
		background: var(--ll-paper);
		font: 400 15px var(--ll-sans);
		color: var(--ll-london-20);
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.control-foot {
		margin: 2px 0 0;
		font-size: 13px;
		color: var(--ll-london-35);
		display: flex;
		flex-wrap: wrap;
		gap: 2px var(--ll-space-base);
	}
	.note {
		color: var(--ll-red-42);
	}
	:focus-visible {
		outline: 2px solid var(--ll-london-5);
		outline-offset: 2px;
	}
</style>
