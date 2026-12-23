// Vendored sources, checked from the JS side too: the browser engine's data must come from the
// same hashed files the Python oracle reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VENDOR = join(ROOT, 'vendor');

function walk(dir) {
	return readdirSync(dir).flatMap((name) => {
		const p = join(dir, name);
		return statSync(p).isDirectory() ? walk(p) : [p];
	});
}

for (const [name, commit] of [['payout-math', '557ac5c'], ['reserve-math', '751073d']]) {
	test(`${name} matches its MANIFEST hash for hash`, () => {
		const root = join(VENDOR, name);
		const m = JSON.parse(readFileSync(join(root, 'MANIFEST.json'), 'utf8'));
		assert.ok(m.source_commit.startsWith(commit), `pinned commit is ${m.source_commit}`);
		const onDisk = walk(root)
			.map((p) => relative(root, p).split(sep).join('/'))
			.filter((p) => p !== 'MANIFEST.json')
			.sort();
		assert.deepEqual(onDisk, Object.keys(m.sha256).sort());
		for (const [rel, want] of Object.entries(m.sha256)) {
			const got = createHash('sha256').update(readFileSync(join(root, rel))).digest('hex');
			assert.equal(got, want, `${name}/${rel} drifted from its pinned hash`);
		}
	});
}

test('planted truth is not vendored', () => {
	assert.equal(existsSync(join(VENDOR, 'payout-math', 'data', 'planted.csv')), false);
});

test('lailara-frame 1.6.0 served from static/lailara matches its MANIFEST hash for hash', () => {
	const m = JSON.parse(readFileSync(join(VENDOR, 'lailara-frame', 'MANIFEST.json'), 'utf8'));
	assert.equal(m.source_version, '1.6.0');
	assert.ok(m.source_commit.startsWith('30d5e03'), `pinned commit is ${m.source_commit}`);
	assert.match(readFileSync(join(ROOT, 'static', 'lailara', 'lailara-frame.css'), 'utf8'), /lailara-frame\.css — v1\.6\.0/);
	const root = join(ROOT, 'static', 'lailara');
	const onDisk = walk(root).map((p) => relative(root, p).split(sep).join('/')).sort();
	assert.deepEqual(onDisk, Object.keys(m.sha256).sort());
	for (const [rel, want] of Object.entries(m.sha256)) {
		const got = createHash('sha256').update(readFileSync(join(root, rel))).digest('hex');
		assert.equal(got, want, `static/lailara/${rel} drifted from 1.6.0`);
	}
});
