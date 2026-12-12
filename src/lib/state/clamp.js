// One control change applied to a design (RULES sections 2 and 3): snapped to the control's step,
// held inside its bounds and short of its neighbours, with one line saying why when it was held.
import { BOUNDS, METHODS, RESETS, resetOf, thresholdBounds } from '../engine/design.js';
import { formatDollars, formatRate, notes } from '../copy.js';

const snap = (v, b) => b.min + Math.round((v - b.min) / b.step) * b.step;

function bounded(v, b, rangeNote) {
	const s = snap(v, b);
	if (s < b.min) return [b.min, rangeNote];
	if (s > b.max) return [b.max, rangeNote];
	return [s, null];
}

const thresholdRange = (b) => notes.range(formatDollars(b.min), formatDollars(b.max));
const rateRange = (b) => notes.range(formatRate(b.min), formatRate(b.max));

/**
 * @param design a valid design (not mutated)
 * @param change {field: 'threshold'|'rate'|'method'|'growth'|'hurdle'|'reset', tier?: 2|3|4, value}
 * @returns {{design, note: string|null}}
 */
export function applyChange(design, change) {
	const d = structuredClone(design);
	const i = change.tier - 2;
	let note = null;
	switch (change.field) {
		case 'threshold': {
			const b = thresholdBounds(d);
			let [v, n] = bounded(change.value, b, thresholdRange(b));
			note = n;
			const step = b.step;
			if (i > 0 && v <= d.thresholds[i - 1]) [v, note] = [d.thresholds[i - 1] + step, notes.thresholdAbove(change.tier - 1)];
			if (i < 2 && v >= d.thresholds[i + 1]) [v, note] = [d.thresholds[i + 1] - step, notes.thresholdBelow(change.tier + 1)];
			d.thresholds[i] = v;
			break;
		}
		case 'rate': {
			let [v, n] = bounded(change.value, BOUNDS.rate, rateRange(BOUNDS.rate));
			note = n;
			if (i > 0 && v < d.rates_ppm[i - 1]) [v, note] = [d.rates_ppm[i - 1], notes.rateAtLeast(change.tier - 1)];
			if (i < 2 && v > d.rates_ppm[i + 1]) [v, note] = [d.rates_ppm[i + 1], notes.rateAtMost(change.tier + 1)];
			d.rates_ppm[i] = v;
			break;
		}
		case 'method':
			if (!METHODS.includes(change.value)) throw new Error(`unknown method ${change.value}`);
			d.methods[i] = change.value;
			break;
		case 'growth':
			[d.growth_ppm, note] = bounded(change.value, BOUNDS.growth, rateRange(BOUNDS.growth));
			break;
		case 'hurdle':
			[d.hurdle_pct, note] = bounded(change.value, BOUNDS.hurdle, notes.range(`${BOUNDS.hurdle.min}%`, `${BOUNDS.hurdle.max}%`));
			break;
		case 'reset':
			if (!RESETS.includes(change.value)) throw new Error(`unknown reset ${change.value}`);
			if (change.value === resetOf(d)) break;
			return change.value === 'annual' ? toAnnual(d) : toQuarterly(d);
		default:
			throw new Error(`unknown control ${change.field}`);
	}
	return { design: d, note };
}

// RULES section 8: switching the reset period rescales the thresholds so the same tiers mean the
// same pace of buying. A year is four quarters; annual bounds are four times the quarterly ones.
function toAnnual(d) {
	d.thresholds = d.thresholds.map((t) => t * 4);
	d.reset = 'annual';
	return { design: d, note: notes.toAnnual };
}

function toQuarterly(d) {
	const b = BOUNDS.threshold;
	const t = d.thresholds.map((x) => Math.max(b.min, Math.floor(x / 4 / b.step) * b.step));
	// Rounding down can make neighbours equal; push each up a step, then pull back under the bound.
	for (let i = 1; i < 3; i++) if (t[i] <= t[i - 1]) t[i] = t[i - 1] + b.step;
	t[2] = Math.min(t[2], b.max);
	for (let i = 1; i >= 0; i--) if (t[i] >= t[i + 1]) t[i] = t[i + 1] - b.step;
	d.thresholds = t;
	delete d.reset;
	return { design: d, note: notes.toQuarterly };
}
