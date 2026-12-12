// Control clamping (RULES sections 2 and 3, AE4): a control stops instead of breaking a constraint.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PUBLISHED, validateDesign } from '../src/lib/engine/design.js';
import { applyChange } from '../src/lib/state/clamp.js';

const pub = () => structuredClone({ ...PUBLISHED, thresholds: [...PUBLISHED.thresholds], rates_ppm: [...PUBLISHED.rates_ppm], methods: [...PUBLISHED.methods] });

const cases = [
	['AE4: Tier 2 dragged onto Tier 3 stops one step below it', { field: 'threshold', tier: 2, value: 16_380_000 }, (d) => d.thresholds[0], 16_370_000, 'Kept below the Tier 3 threshold.'],
	['Tier 3 dragged below Tier 2 stops one step above it', { field: 'threshold', tier: 3, value: 1_000_000 }, (d) => d.thresholds[1], 5_080_000, 'Kept above the Tier 2 threshold.'],
	['Tier 4 typed past the bound clamps to it', { field: 'threshold', tier: 4, value: 80_000_000 }, (d) => d.thresholds[2], 70_000_000, 'Allowed range is $100 to $700,000.'],
	['Tier 2 typed below the bound clamps to it', { field: 'threshold', tier: 2, value: 0 }, (d) => d.thresholds[0], 10_000, 'Allowed range is $100 to $700,000.'],
	['a threshold off the step rounds to the nearest step, no note', { field: 'threshold', tier: 2, value: 5_075_000 }, (d) => d.thresholds[0], 5_080_000, null],
	['Tier 2 rate above Tier 3 stops at it', { field: 'rate', tier: 2, value: 40_000 }, (d) => d.rates_ppm[0], 32_500, 'Kept at or below the Tier 3 rate.'],
	['Tier 4 rate below Tier 3 stops at it', { field: 'rate', tier: 4, value: 20_000 }, (d) => d.rates_ppm[2], 32_500, 'Kept at or above the Tier 3 rate.'],
	['a rate off the step rounds', { field: 'rate', tier: 3, value: 33_200 }, (d) => d.rates_ppm[1], 33_000, null],
	['growth above 3% clamps', { field: 'growth', value: 50_000 }, (d) => d.growth_ppm, 30_000, 'Allowed range is 0.00% to 3.00%.'],
	['hurdle below 100% clamps', { field: 'hurdle', value: 99 }, (d) => d.hurdle_pct, 100, 'Allowed range is 100% to 150%.'],
	['method switch', { field: 'method', tier: 3, value: 'incremental' }, (d) => d.methods[1], 'incremental', null]
];
for (const [name, change, pick, want, note] of cases) {
	test(name, () => {
		const before = pub();
		const r = applyChange(before, change);
		assert.equal(pick(r.design), want);
		assert.equal(r.note, note);
		assert.deepEqual(validateDesign(r.design), { ok: true });
		assert.deepEqual(before, pub(), 'input design is not mutated');
	});
}

test('an unknown field or method is refused', () => {
	assert.throws(() => applyChange(pub(), { field: 'colour', value: 1 }));
	assert.throws(() => applyChange(pub(), { field: 'method', tier: 2, value: 'marginal' }));
});

test('U10: switching to annual multiplies every threshold by four, with a note', () => {
	const r = applyChange(pub(), { field: 'reset', value: 'annual' });
	assert.equal(r.design.reset, 'annual');
	assert.deepEqual(r.design.thresholds, [20_280_000, 65_520_000, 131_040_000]);
	assert.equal(r.note, 'Thresholds multiplied by four to count a full year of volume.');
	assert.deepEqual(validateDesign(r.design), { ok: true });
});

test('U10: switching back divides by four, rounds down to the $100 step, and restores the published design', () => {
	const annual = applyChange(pub(), { field: 'reset', value: 'annual' }).design;
	const back = applyChange(annual, { field: 'reset', value: 'quarterly' });
	assert.deepEqual(back.design, pub(), 'no reset key left behind');
	assert.equal(back.note, 'Thresholds divided by four to count one quarter of volume.');
	const odd = { ...annual, thresholds: [20_290_000, 65_520_000, 131_040_000] };
	assert.equal(applyChange(odd, { field: 'reset', value: 'quarterly' }).design.thresholds[0], 5_070_000);
});

test('U10: dividing by four never lets thresholds collide or pass the quarterly bound', () => {
	const annual = { ...pub(), reset: 'annual', thresholds: [279_970_000, 279_980_000, 279_990_000] };
	const r = applyChange(annual, { field: 'reset', value: 'quarterly' });
	assert.deepEqual(validateDesign(r.design), { ok: true });
	assert.deepEqual(r.design.thresholds, [69_980_000, 69_990_000, 70_000_000]);
	const low = { ...pub(), reset: 'annual', thresholds: [10_000, 20_000, 30_000] };
	assert.deepEqual(applyChange(low, { field: 'reset', value: 'quarterly' }).design.thresholds, [10_000, 20_000, 30_000]);
});

test('U10: in annual mode a threshold clamps to the annual bound', () => {
	const annual = applyChange(pub(), { field: 'reset', value: 'annual' }).design;
	const r = applyChange(annual, { field: 'threshold', tier: 4, value: 300_000_000 });
	assert.equal(r.design.thresholds[2], 280_000_000);
	assert.equal(r.note, 'Allowed range is $100 to $2,800,000.');
	assert.throws(() => applyChange(annual, { field: 'reset', value: 'monthly' }));
});
