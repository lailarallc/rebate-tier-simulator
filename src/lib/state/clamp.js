// One control change applied to a design (RULES sections 2 and 3): snapped to the control's step,
// held inside its bounds and short of its neighbours, with one line saying why when it was held.
import { BOUNDS, METHODS } from '../engine/design.js';
import { formatDollars, formatRate, notes } from '../copy.js';

const snap = (v, b) => b.min + Math.round((v - b.min) / b.step) * b.step;

function bounded(v, b, rangeNote) {
	const s = snap(v, b);
	if (s < b.min) return [b.min, rangeNote];
	if (s > b.max) return [b.max, rangeNote];
	return [s, null];
}

const thresholdRange = () => notes.range(formatDollars(BOUNDS.threshold.min), formatDollars(BOUNDS.threshold.max));
const rateRange = (b) => notes.range(formatRate(b.min), formatRate(b.max));

/**
 * @param design a valid design (not mutated)
 * @param change {field: 'threshold'|'rate'|'method'|'growth'|'hurdle', tier?: 2|3|4, value}
 * @returns {{design, note: string|null}}
 */
export function applyChange(design, change) {
	const d = structuredClone(design);
	const i = change.tier - 2;
	let note = null;
	switch (change.field) {
		case 'threshold': {
			let [v, n] = bounded(change.value, BOUNDS.threshold, thresholdRange());
			note = n;
			const step = BOUNDS.threshold.step;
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
		default:
			throw new Error(`unknown control ${change.field}`);
	}
	return { design: d, note };
}
