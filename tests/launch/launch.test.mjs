// Run at launch only (npm run test:launch). Fails while any owner placeholder or noindex remains.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const built = path.join(repo, 'build');

test('the built site exists', () => assert.ok(fs.existsSync(path.join(built, 'index.html'))));
test('no [MAX: ...] placeholder in the built page', () => {
	assert.doesNotMatch(fs.readFileSync(path.join(built, 'index.html'), 'utf8'), /\[MAX:/);
});
test('noindex removed from the page and the headers together', () => {
	assert.doesNotMatch(fs.readFileSync(path.join(built, 'index.html'), 'utf8'), /noindex/);
	assert.doesNotMatch(fs.readFileSync(path.join(built, '_headers'), 'utf8'), /noindex/);
});
