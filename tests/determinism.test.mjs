// Invariant 5: the same URL state produces byte-identical output.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { verdict } from '../src/lib/engine/payout.js';
import { decodeDesign } from '../src/lib/state/url.js';

const volumes = JSON.parse(readFileSync(new URL('../src/lib/data/volumes.json', import.meta.url), 'utf8'));
const urls = ['', 'v=1&m=iii', 'v=1&t2=45000&t4=300000&r4=6&g=1&h=110', 'v=1&r2=abc', 'v=1&t2=163800'];

for (const url of urls) {
	test(`URL "${url || '(empty)'}" gives byte-identical output on every read`, () => {
		const once = JSON.stringify(verdict(decodeDesign(url).design, volumes));
		const twice = JSON.stringify(verdict(decodeDesign(url).design, volumes));
		assert.equal(once, twice);
	});
}

test('two different spellings of the same design give the same output', () => {
	const a = JSON.stringify(verdict(decodeDesign('v=1&h=120&g=1').design, volumes));
	const b = JSON.stringify(verdict(decodeDesign('g=1.00&v=1&h=120').design, volumes));
	assert.equal(a, b);
});
