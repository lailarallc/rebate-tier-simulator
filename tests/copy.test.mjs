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

test('owner placeholders are exact', () => {
	assert.deepEqual(copy.PLACEHOLDERS, {
		intro: '[MAX: intro]',
		verdict: '[MAX: verdict sentence]',
		practitioner: '[MAX: practitioner note]'
	});
});
