// Pre-registered copy (RULES section 9): written before src/lib/copy.js existed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as copy from '../src/lib/copy.js';

test('money formats: dollars and cents, hyphen-minus for negatives', () => {
	assert.equal(copy.formatCents(39_650_876), '$396,508.76');
	assert.equal(copy.formatCents(0), '$0.00');
	assert.equal(copy.formatCents(-123_456), '-$1,234.56');
	assert.equal(copy.formatCents(5), '$0.05');
	assert.equal(copy.formatSignedCents(123_456), '+$1,234.56');
	assert.equal(copy.formatSignedCents(-123_456), '-$1,234.56');
	assert.equal(copy.formatSignedCents(0), '$0.00');
});

test('threshold and compact formats', () => {
	assert.equal(copy.formatDollars(5_070_000), '$50,700');
	assert.equal(copy.formatDollars(70_000_000), '$700,000');
	assert.equal(copy.formatCompact(0), '$0');
	assert.equal(copy.formatCompact(35_000_000), '$350K');
	assert.equal(copy.formatCompact(5_070_000), '$50.7K');
	assert.equal(copy.formatCompact(120_000_000), '$1.2M');
});

test('rate format: two decimals and a percent sign', () => {
	assert.equal(copy.formatRate(17_500), '1.75%');
	assert.equal(copy.formatRate(100_000), '10.00%');
	assert.equal(copy.formatRate(500), '0.05%');
	assert.equal(copy.formatRate(0), '0.00%');
});

test('verdict states (RULES section 9)', () => {
	assert.equal(copy.changeLine(0), 'Same as the published rules');
	assert.equal(copy.changeLine(1_234_500), '+$12,345.00 more than the published rules');
	assert.equal(copy.changeLine(-1_234_500), '$12,345.00 less than the published rules');
	assert.equal(copy.withinReachLine(0, 20), 'No distributor is within reach of a threshold');
	assert.equal(copy.withinReachLine(1, 20), '1 of 20 distributors');
	assert.equal(copy.withinReachLine(7, 20), '7 of 20 distributors');
	assert.equal(copy.topTierLine(0, 20), 'No distributor reaches Tier 4');
	assert.equal(copy.topTierLine(9, 20), '9 of 20 distributors');
});

test('method line names every tier', () => {
	assert.equal(copy.methodLine(['retroactive', 'retroactive', 'incremental']),
		'Tier 2 retroactive, Tier 3 retroactive, Tier 4 incremental');
	assert.equal(copy.methodLine(['incremental', 'incremental', 'incremental']),
		'Tier 2 incremental, Tier 3 incremental, Tier 4 incremental');
});

test('compact verdict bar, one line of figures', () => {
	const v = { totalCents: 39_650_876, deltaCents: 0, nearCliffDistributors: 6, topTierDistributors: 9 };
	assert.equal(copy.compactVerdict(v), 'Pays $396,508.76 · same as published · 6 within reach · 9 at Tier 4');
	assert.equal(copy.compactVerdict({ ...v, deltaCents: -100 }),
		'Pays $396,508.76 · -$1.00 against published · 6 within reach · 9 at Tier 4');
});

test('clamp notes', () => {
	assert.equal(copy.notes.thresholdBelow(3), 'Kept below the Tier 3 threshold.');
	assert.equal(copy.notes.thresholdAbove(2), 'Kept above the Tier 2 threshold.');
	assert.equal(copy.notes.rateAtMost(3), 'Kept at or below the Tier 3 rate.');
	assert.equal(copy.notes.rateAtLeast(3), 'Kept at or above the Tier 3 rate.');
	assert.equal(copy.notes.range('$100', '$700,000'), 'Allowed range is $100 to $700,000.');
	assert.equal(copy.notes.typeDollars, 'Type a dollar amount, such as 50700.');
	assert.equal(copy.notes.typePercent, 'Type a percent, such as 1.75.');
	assert.equal(copy.notes.typeWhole, 'Type a whole percent, such as 113.');
});

test('no owner placeholder is left (practitioner note retitled "What the sources say", 2026-12-12)', () => {
	assert.equal(copy.PLACEHOLDERS, undefined);
});

test('owner copy, verbatim (2026-12-12)', () => {
	assert.equal(copy.INTRO,
		'Galewick Climate Systems pays 20 distributors a tiered volume rebate. Below are its published rules and its 2025 purchases, both invented for this site. Drag a threshold or a rate and watch what the program pays, who gets it, and who ends up one good quarter short of the next tier.');
	assert.equal(copy.VERDICT_SENTENCE,
		'A threshold does two jobs at once. It sets what the program pays, and it decides who is close enough to the next tier to chase it. The two numbers below are the second job.');
});

test('annual reset copy (U10)', () => {
	assert.equal(copy.notes.toAnnual, 'Thresholds multiplied by four to count a full year of volume.');
	assert.equal(copy.notes.toQuarterly, 'Thresholds divided by four to count one quarter of volume.');
	assert.equal(copy.annualUnanchored, 'Annual reset has no published figure to check against. Galewick resets every quarter.');
	assert.equal(copy.topTierLabel('quarterly'), 'Reach Tier 4 in at least one quarter');
	assert.equal(copy.topTierLabel('annual'), 'Reach Tier 4 on the year');
	const v = { totalCents: 39_650_876, deltaCents: 0, nearCliffDistributors: 6, topTierDistributors: 9, reset: 'annual' };
	assert.equal(copy.compactVerdict(v), 'Pays $396,508.76 · same as published · 6 within reach · 9 at Tier 4 · annual reset');
});

test('who gains and who loses (2027 refresh)', () => {
	assert.equal(copy.gainLine(0, 0), 'No distributor gains');
	assert.equal(copy.gainLine(1, 12_345), '1 distributor, +$123.45 in all');
	assert.equal(copy.gainLine(7, 1_234_500), '7 distributors, +$12,345.00 in all');
	assert.equal(copy.loseLine(0, 0), 'No distributor loses');
	assert.equal(copy.loseLine(1, 12_345), '1 distributor, -$123.45 in all');
	assert.equal(copy.loseLine(4, 1_234_500), '4 distributors, -$12,345.00 in all');
	assert.equal(copy.unchangedLine(20, 20), 'All 20 distributors');
	assert.equal(copy.unchangedLine(9, 20), '9 of 20 distributors');
});
