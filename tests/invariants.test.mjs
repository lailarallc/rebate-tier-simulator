// Readiness gate: the five invariants frozen in docs/RULES.md section 7, over seeded random designs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { BOUNDS, PUBLISHED, clonePublished, validateDesign } from '../src/lib/engine/design.js';
import { scoreDesign, verdict } from '../src/lib/engine/payout.js';

const volumes = JSON.parse(readFileSync(new URL('../src/lib/data/volumes.json', import.meta.url), 'utf8'));
const N = 400;

// Seed derived from a fixed string, not chosen (house rule).
const SEED = createHash('sha256').update('rebate-tier-simulator/invariants/v1').digest().readUInt32BE(0);
function rng(seed) {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const onSteps = (r, b) => b.min + int(r, 0, (b.max - b.min) / b.step) * b.step;

function randomDesign(r) {
	const thresholds = [onSteps(r, BOUNDS.threshold), onSteps(r, BOUNDS.threshold), onSteps(r, BOUNDS.threshold)].sort((a, b) => a - b);
	if (new Set(thresholds).size < 3) return randomDesign(r);
	const rates_ppm = [onSteps(r, BOUNDS.rate), onSteps(r, BOUNDS.rate), onSteps(r, BOUNDS.rate)].sort((a, b) => a - b);
	const methods = [0, 1, 2].map(() => (r() < 0.5 ? 'retroactive' : 'incremental'));
	return { thresholds, rates_ppm, methods, growth_ppm: onSteps(r, BOUNDS.growth), hurdle_pct: onSteps(r, BOUNDS.hurdle) };
}
// Most random thresholds sit far from Galewick's volumes; half the designs perturb the published one
// so the invariants are exercised where members actually are.
function nearPublished(r) {
	const d = randomDesign(r);
	const thresholds = PUBLISHED.thresholds.map((t) => t + int(r, -200, 200) * BOUNDS.threshold.step);
	return { ...d, thresholds };
}
function* designs(seedOffset) {
	const r = rng(SEED + seedOffset);
	let made = 0;
	while (made < N) {
		const d = made % 2 ? randomDesign(r) : nearPublished(r);
		if (validateDesign(d).ok) {
			made++;
			yield [d, r];
		}
	}
}
const total = (d) => scoreDesign(d, volumes).total;
const payouts = (d) => scoreDesign(d, volumes).members.flatMap((m) => m.quarters.map((q) => q.payout));

test(`invariant 1: raising any rate never lowers total payout (${N} designs)`, () => {
	let raised = 0;
	for (const [d, r] of designs(1)) {
		const which = int(r, 0, 3);
		const up = structuredClone(d);
		const steps = int(r, 1, 40);
		if (which === 3) up.growth_ppm = Math.min(BOUNDS.growth.max, d.growth_ppm + steps * BOUNDS.growth.step);
		else {
			const ceiling = which < 2 ? d.rates_ppm[which + 1] : BOUNDS.rate.max;
			up.rates_ppm[which] = Math.min(ceiling, d.rates_ppm[which] + steps * BOUNDS.rate.step);
		}
		assert.ok(validateDesign(up).ok);
		assert.ok(total(up) >= total(d), `raising ${which} lowered total: ${JSON.stringify(d)}`);
		raised++;
	}
	assert.equal(raised, N);
});

test(`invariant 2: with every tier retroactive, raising a threshold never raises total payout (${N} designs)`, () => {
	for (const [d0, r] of designs(2)) {
		const d = { ...d0, methods: ['retroactive', 'retroactive', 'retroactive'] };
		const k = int(r, 0, 2);
		const up = structuredClone(d);
		const ceiling = k < 2 ? d.thresholds[k + 1] - BOUNDS.threshold.step : BOUNDS.threshold.max;
		up.thresholds[k] = Math.min(ceiling, d.thresholds[k] + int(r, 1, 300) * BOUNDS.threshold.step);
		assert.ok(validateDesign(up).ok);
		assert.ok(total(up) <= total(d), `raising threshold ${k} raised total: ${JSON.stringify(d)}`);
	}
});

test(`invariant 3: switching any tier from retroactive to incremental never raises any member's payout (${N} designs)`, () => {
	let switched = 0;
	for (const [d] of designs(3)) {
		for (let k = 0; k < 3; k++) {
			if (d.methods[k] !== 'retroactive') continue;
			const inc = structuredClone(d);
			inc.methods[k] = 'incremental';
			const before = payouts(d);
			const after = payouts(inc);
			after.forEach((p, i) => assert.ok(p <= before[i], `tier ${k + 2} switch raised quarter ${i}: ${JSON.stringify(d)}`));
			switched++;
		}
	}
	assert.ok(switched > N);
});

test('invariant 4: resetting to published rules after any design reproduces parity exactly', () => {
	const before = JSON.stringify(PUBLISHED);
	for (const [d] of designs(4)) total(d);
	assert.equal(JSON.stringify(PUBLISHED), before, 'scoring other designs left the published rules untouched');
	const reset = clonePublished();
	assert.equal(total(reset), 39_650_876);
	assert.equal(verdict(reset, volumes).deltaCents, 0);
});

test('invariant 5 (engine half): the same design produces byte-identical output', () => {
	for (const [d] of designs(5)) {
		assert.equal(JSON.stringify(verdict(d, volumes)), JSON.stringify(verdict(structuredClone(d), volumes)));
	}
});

// U10: invariants 1 to 3 again with the annual reset, scored on the year (RULES section 8).
function* annualDesigns(seedOffset) {
	const r = rng(SEED + seedOffset);
	let made = 0;
	while (made < N) {
		const d = made % 2 ? randomDesign(r) : nearPublished(r);
		const a = { ...d, reset: 'annual', thresholds: d.thresholds.map((t) => t * 4) };
		if (validateDesign(a).ok) {
			made++;
			yield [a, r];
		}
	}
}
const yearPayouts = (d) => scoreDesign(d, volumes).members.map((m) => m.year.payout);

test(`annual reset, invariant 1: raising any rate never lowers total payout (${N} designs)`, () => {
	for (const [d, r] of annualDesigns(11)) {
		const up = structuredClone(d);
		const which = int(r, 0, 3);
		if (which === 3) up.growth_ppm = Math.min(BOUNDS.growth.max, d.growth_ppm + BOUNDS.growth.step);
		else up.rates_ppm[which] = Math.min(which < 2 ? d.rates_ppm[which + 1] : BOUNDS.rate.max, d.rates_ppm[which] + BOUNDS.rate.step);
		assert.ok(total(up) >= total(d), JSON.stringify(d));
	}
});

test(`annual reset, invariant 2: with every tier retroactive, raising a threshold never raises total payout (${N} designs)`, () => {
	for (const [d0, r] of annualDesigns(12)) {
		const d = { ...d0, methods: ['retroactive', 'retroactive', 'retroactive'] };
		const k = int(r, 0, 2);
		const up = structuredClone(d);
		const ceiling = k < 2 ? d.thresholds[k + 1] - BOUNDS.annualThreshold.step : BOUNDS.annualThreshold.max;
		up.thresholds[k] = Math.min(ceiling, d.thresholds[k] + int(r, 1, 1200) * BOUNDS.annualThreshold.step);
		assert.ok(validateDesign(up).ok);
		assert.ok(total(up) <= total(d), JSON.stringify(d));
	}
});

test(`annual reset, invariant 3: switching a tier to incremental never raises any member's payout (${N} designs)`, () => {
	for (const [d] of annualDesigns(13)) {
		for (let k = 0; k < 3; k++) {
			if (d.methods[k] !== 'retroactive') continue;
			const inc = structuredClone(d);
			inc.methods[k] = 'incremental';
			const before = yearPayouts(d);
			yearPayouts(inc).forEach((p, i) => assert.ok(p <= before[i], JSON.stringify(d)));
		}
	}
});

test('annual reset leaves the quarterly default and parity untouched', () => {
	assert.equal(PUBLISHED.reset, undefined);
	assert.equal(total(structuredClone(PUBLISHED)), 39_650_876);
});

test('who gains and who loses: the two sums are the change in payout, on every random design', () => {
	const r = rng(SEED ^ 0x2027);
	const pub = verdict(PUBLISHED, volumes);
	assert.deepEqual([pub.gainers, pub.gainCents, pub.losers, pub.lossCents, pub.unchanged], [0, 0, 0, 0, pub.distributors]);
	for (let i = 0; i < N; i++) {
		const d = randomDesign(r);
		const v = verdict(d, volumes);
		assert.equal(v.gainCents - v.lossCents, v.deltaCents);
		assert.equal(v.gainers + v.losers + v.unchanged, v.distributors);
		assert.equal(v.gainers, v.members.filter((m) => m.deltaCents > 0).length);
		assert.equal(v.lossCents, v.members.filter((m) => m.deltaCents < 0).reduce((t, m) => t - m.deltaCents, 0));
		assert.ok(v.gainCents >= 0 && v.lossCents >= 0);
	}
});
