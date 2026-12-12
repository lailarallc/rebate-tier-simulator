// Engine against hand-worked vectors (tests/golden/hand-vectors.json) and the RULES constraints.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUBLISHED, validateDesign, parseRatePct, formatRatePct } from '../src/lib/engine/design.js';
import { quarterResult, floorDiv } from '../src/lib/engine/payout.js';

const hand = JSON.parse(readFileSync(new URL('./golden/hand-vectors.json', import.meta.url), 'utf8'));

for (const v of hand.vectors) {
	test(`hand vector: ${v.name}`, () => {
		const design = { ...PUBLISHED, ...(v.design ?? {}) };
		const q = { quarter: 1, volume_cents: v.volume, baseline_cents: v.baseline ?? null, enrolled: v.enrolled ?? true };
		const r = quarterResult(q, design);
		assert.equal(r.payout, v.payout, `payout (worked: ${v.worked})`);
		assert.equal(r.tier, v.tier, 'tier');
		assert.equal(r.nearCliff, v.near_cliff, 'within reach');
	});
}

test('floorDiv floors toward negative infinity, like Python //', () => {
	assert.equal(floorDiv(7, 2), 3);
	assert.equal(floorDiv(-7, 2), -4);
	assert.equal(floorDiv(-1_000_000, 1_000_000), -1);
	assert.equal(floorDiv(88_725_997_500, 1_000_000), 88_725);
});

test('floorDiv refuses products beyond 2^53', () => {
	assert.throws(() => floorDiv(2 ** 53 + 2, 1_000_000), /safe integer/);
});

test('rates parse from decimal strings into millionths', () => {
	assert.equal(parseRatePct('1.75'), 17_500);
	assert.equal(parseRatePct('0.05'), 500);
	assert.equal(parseRatePct('10'), 100_000);
	assert.equal(parseRatePct('3.25'), 32_500);
	assert.equal(formatRatePct(17_500), '1.75');
	assert.equal(formatRatePct(100_000), '10.00');
	assert.throws(() => parseRatePct('1.2345678'));
	assert.throws(() => parseRatePct('abc'));
});

test('the published design is valid', () => {
	assert.deepEqual(validateDesign(PUBLISHED), { ok: true });
});

const bad = [
	['thresholds out of order', { thresholds: [16_380_000, 5_070_000, 32_760_000] }],
	['equal thresholds', { thresholds: [5_070_000, 5_070_000, 32_760_000] }],
	['threshold off the $100 step', { thresholds: [5_070_050, 16_380_000, 32_760_000] }],
	['threshold above the bound', { thresholds: [5_070_000, 16_380_000, 70_010_000] }],
	['descending rates', { rates_ppm: [32_500, 17_500, 52_500] }],
	['rate off the 0.05% step', { rates_ppm: [17_600, 32_500, 52_500] }],
	['rate above 10%', { rates_ppm: [17_500, 32_500, 100_500] }],
	['unknown method', { methods: ['retroactive', 'marginal', 'incremental'] }],
	['growth above 3%', { growth_ppm: 30_500 }],
	['hurdle below 100%', { hurdle_pct: 99 }],
	['hurdle not an integer', { hurdle_pct: 113.5 }],
];
for (const [name, override] of bad) {
	test(`rejects a design with ${name}`, () => {
		const r = validateDesign({ ...PUBLISHED, ...override });
		assert.equal(r.ok, false);
		assert.ok(r.reason.length > 0);
	});
}

test('an invalid design is never computed', () => {
	const q = { quarter: 1, volume_cents: 40_000_000, baseline_cents: null, enrolled: true };
	assert.throws(() => quarterResult(q, { ...PUBLISHED, rates_ppm: [32_500, 17_500, 52_500] }), /invalid design/);
});

// Added for the views (U7, U9). Hand-worked from RULES section 1 before the functions existed.
import { jumpAt } from '../src/lib/engine/payout.js';

test('jump at each published threshold: retroactive tiers jump, incremental Tier 4 moves a cent', () => {
	// T2: 1.75% x 50,700 = 887.25 against 0 one cent below
	assert.equal(jumpAt(2, PUBLISHED), 88_725);
	// T3: 3.25% x 163,800 = 5,323.50 against floor(16,379,999 x 1.75%) = 2,866.49
	assert.equal(jumpAt(3, PUBLISHED), 532_350 - 286_649);
	// T4: P3(32,760,000) = 1,064,700 against floor(32,759,999 x 3.25%) = 1,064,699
	assert.equal(jumpAt(4, PUBLISHED), 1);
});

test('reach names the threshold a quarter is within reach of, and the shortfall', () => {
	const q = (v) => ({ quarter: 1, volume_cents: v, baseline_cents: null, enrolled: true });
	assert.deepEqual(quarterResult(q(4_563_000), PUBLISHED).reach, { tier: 2, threshold: 5_070_000, shortfall: 507_000 });
	assert.deepEqual(quarterResult(q(32_759_999), PUBLISHED).reach, { tier: 4, threshold: 32_760_000, shortfall: 1 });
	assert.equal(quarterResult(q(4_562_999), PUBLISHED).reach, null);
	assert.equal(quarterResult(q(5_070_000), PUBLISHED).reach, null);
});
