// Readiness gate: the browser engine is the same engine as Payout Math and Reserve Math.
// Anchors: vendored Reserve Math earned.json (A3) and the Python oracle's golden designs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PUBLISHED } from '../src/lib/engine/design.js';
import { scoreDesign, verdict } from '../src/lib/engine/payout.js';

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const volumes = read('../src/lib/data/volumes.json');
const earned = read('../vendor/reserve-math/build/earned.json');
const golden = read('./golden/oracle-designs.json');
const PARITY_CENTS = 39_650_876;

test('published design reproduces the parity total to the cent ($396,508.76)', () => {
	assert.equal(scoreDesign(PUBLISHED, volumes).total, PARITY_CENTS);
	assert.equal(verdict(PUBLISHED, volumes).deltaCents, 0);
});

test('published design reproduces every distributor-quarter in Reserve Math earned.json', () => {
	const scored = new Map(scoreDesign(PUBLISHED, volumes).members.map((m) => [m.id, m]));
	const rows = earned.rows.filter((r) => r.program === 'volume_rebate');
	assert.equal(rows.length, 20);
	let checked = 0;
	for (const r of rows) {
		const m = scored.get(r.member_id);
		assert.ok(m, `${r.member_id} missing from volumes`);
		for (let q = 1; q <= 4; q++) {
			assert.equal(m.quarters[q - 1].payout, r.in_quarter_cents[String(q)], `${r.member_id} Q${q}`);
			checked++;
		}
		assert.equal(m.total, r.to_date_cents['4'], `${r.member_id} full year`);
	}
	assert.equal(checked, 80);
});

test('the JS published design is the one the oracle reads from vendored parameters.json', () => {
	const pub = golden.designs.find((g) => g.name === 'published');
	assert.deepEqual({ ...PUBLISHED, thresholds: [...PUBLISHED.thresholds], rates_ppm: [...PUBLISHED.rates_ppm], methods: [...PUBLISHED.methods] }, pub.design);
});

test(`every oracle design matches the Python oracle to the cent (${golden.designs.length} designs, quarterly and annual)`, () => {
	assert.ok(golden.designs.length >= 60);
	assert.ok(golden.designs.filter((g) => g.design.reset === 'annual').length >= 20, 'annual designs present');
	for (const g of golden.designs) {
		const scored = scoreDesign(g.design, volumes);
		for (const m of scored.members) {
			const got = g.design.reset === 'annual' ? [m.year.payout] : m.quarters.map((q) => q.payout);
			assert.deepEqual(got, g.payouts[m.id], `${g.name} ${m.id}`);
		}
	}
});
