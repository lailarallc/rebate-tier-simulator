// A design: the five published rules a program owner can change (docs/RULES.md sections 2 and 3).
// Money in integer cents, rates in integer millionths, hurdle in integer percent.

export const METHODS = ['retroactive', 'incremental'];
// The reset period (RULES section 8). A design without `reset` resets quarterly, as published.
export const RESETS = ['quarterly', 'annual'];

// Galewick's published rulebook (ANCHORS A1). tests/parity.test.mjs checks this equals the design
// the Python oracle reads from the vendored parameters.json.
export const PUBLISHED = Object.freeze({
	thresholds: Object.freeze([5_070_000, 16_380_000, 32_760_000]),
	rates_ppm: Object.freeze([17_500, 32_500, 52_500]),
	methods: Object.freeze(['retroactive', 'retroactive', 'incremental']),
	growth_ppm: 7_500,
	hurdle_pct: 113
});

/** A fresh, unfrozen deep copy of the published design, for state that the page mutates. */
export const clonePublished = () => structuredClone(PUBLISHED);

export const BOUNDS = Object.freeze({
	threshold: { min: 10_000, max: 70_000_000, step: 10_000 },
	annualThreshold: { min: 10_000, max: 280_000_000, step: 10_000 },
	rate: { min: 0, max: 100_000, step: 500 },
	growth: { min: 0, max: 30_000, step: 500 },
	hurdle: { min: 100, max: 150, step: 1 }
});

export const resetOf = (d) => d.reset ?? 'quarterly';
export const thresholdBounds = (d) => (resetOf(d) === 'annual' ? BOUNDS.annualThreshold : BOUNDS.threshold);

const onStep = (x, b) => Number.isSafeInteger(x) && x >= b.min && x <= b.max && (x - b.min) % b.step === 0;

/** @returns {{ok: true} | {ok: false, reason: string}} */
export function validateDesign(d) {
	const fail = (reason) => ({ ok: false, reason });
	if (!d || typeof d !== 'object') return fail('no design');
	const { thresholds: t, rates_ppm: r, methods: m } = d;
	if (!Array.isArray(t) || t.length !== 3) return fail('three thresholds required');
	if (!Array.isArray(r) || r.length !== 3) return fail('three rates required');
	if (!Array.isArray(m) || m.length !== 3) return fail('three methods required');
	if (!RESETS.includes(resetOf(d))) return fail('reset must be quarterly or annual');
	if (!t.every((x) => onStep(x, thresholdBounds(d)))) return fail('threshold outside bounds or off the $100 step');
	if (!(t[0] < t[1] && t[1] < t[2])) return fail('thresholds must rise from tier to tier');
	if (!r.every((x) => onStep(x, BOUNDS.rate))) return fail('rate outside bounds or off the 0.05% step');
	if (!(r[0] <= r[1] && r[1] <= r[2])) return fail('a higher tier cannot pay a lower rate');
	if (!m.every((x) => METHODS.includes(x))) return fail('method must be retroactive or incremental');
	if (!onStep(d.growth_ppm, BOUNDS.growth)) return fail('growth rate outside bounds or off the 0.05% step');
	if (!onStep(d.hurdle_pct, BOUNDS.hurdle)) return fail('hurdle outside 100% to 150% or not a whole percent');
	return { ok: true };
}

/** '1.75' -> 17500. Parsed from the decimal string; never via a binary float. */
export function parseRatePct(text) {
	const m = /^(\d{1,3})(?:\.(\d{1,4}))?$/.exec(String(text).trim());
	if (!m) throw new Error(`not a rate: ${text}`);
	return Number(m[1]) * 10_000 + Number((m[2] ?? '').padEnd(4, '0'));
}

/** 17500 -> '1.75' (two decimals, the control's step). */
export function formatRatePct(ppm) {
	const whole = Math.floor(ppm / 10_000);
	const frac = String(ppm % 10_000).padStart(4, '0');
	return `${whole}.${frac.slice(0, 2)}${frac.slice(2) === '00' ? '' : frac.slice(2)}`;
}
