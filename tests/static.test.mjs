// Greps over the app's own source (src/lib, src/routes, src/app.html, static/_headers): no egress,
// no storage, copy rules (R12), noindex until launch, the house footer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const files = ['src/lib', 'src/routes']
	.flatMap((d) => fs.readdirSync(path.join(repo, d), { recursive: true }).map((f) => path.join(d, String(f)).split(path.sep).join('/')))
	.filter((f) => /\.(js|svelte)$/.test(f))
	.concat(['src/app.html']);
const src = Object.fromEntries(files.map((f) => [f, fs.readFileSync(path.join(repo, f), 'utf8')]));
const hits = (re, except = []) => Object.entries(src).filter(([f, t]) => !except.includes(f) && re.test(t)).map(([f]) => f);
const strip = (t) => t.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const copyFiles = files.filter((f) => f.endsWith('.svelte') || f.endsWith('copy.js') || f.endsWith('.html'));
const URL_MODULE = 'src/lib/state/url.js';

test('no network call in app source', () => {
	assert.deepEqual(hits(/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource/), []);
});
test('no storage, cookies or service worker in app source', () => {
	assert.deepEqual(hits(/localStorage|sessionStorage|indexedDB|document\.cookie|serviceWorker/), []);
});
test('console appears only in the URL writer, which reports a throttled write', () => {
	assert.deepEqual(hits(/console\./, [URL_MODULE]), []);
});
test('no raw HTML rendering', () => {
	assert.deepEqual(hits(/\{@html|innerHTML/), []);
});
test('replaceState appears only in the URL module; no pushState, location writes or goto', () => {
	assert.deepEqual(hits(/history\.replaceState/, [URL_MODULE]), []);
	assert.deepEqual(hits(/history\.pushState|location\.(hash|search|href)\s*=|goto\(/), []);
});
test('no third-party script or analytics in the page shell', () => {
	assert.doesNotMatch(src['src/app.html'], /<script|goatcounter|gtag|googletagmanager/i);
});
test('copy shows no price and sells nothing; no dollar figure typed into source (R12)', () => {
	assert.deepEqual(copyFiles.filter((f) => /\bprice\b|\bpricing\b|\bbook a call\b|\bhire\b|\$\s?\d/i.test(strip(src[f]))), []);
});
test('visitor-facing copy has no em or en dash (R12)', () => {
	assert.deepEqual(copyFiles.filter((f) => /[–—]/.test(strip(src[f]))), []);
});
test('the failed name "Tier Math" appears nowhere a visitor can read', () => {
	assert.deepEqual(copyFiles.filter((f) => /tier\s*math/i.test(strip(src[f]))), []);
});
test('page title is "Threshold Math | Lailara LLC"', () => {
	assert.match(src['src/app.html'], /<title>Threshold Math \| Lailara LLC<\/title>/);
});
test('pre-launch: robots noindex meta in the shell and X-Robots-Tag noindex header', () => {
	assert.match(src['src/app.html'], /<meta name="robots" content="noindex, nofollow"/);
	const headers = fs.readFileSync(path.join(repo, 'static/_headers'), 'utf8');
	assert.match(headers, /X-Robots-Tag: noindex, nofollow/);
	assert.doesNotMatch(headers, /^\s*Content-Security-Policy:.*(default-src|script-src)/m, 'would block the hashed boot script');
});
test('footer first line is the house line, verbatim', () => {
	assert.match(src['src/routes/+layout.svelte'], /Built by <a href="https:\/\/lailarallc\.com"[^>]*>Lailara LLC<\/a>: data hygiene and process hygiene\./);
});
test('the practitioner placeholder stays until the owner supplies the words; the other two are filled', () => {
	const all = Object.values(src).join('\n');
	assert.ok(all.includes('[MAX: practitioner note]'));
	for (const p of ['[MAX: intro]', '[MAX: verdict sentence]']) assert.ok(!all.includes(p), p);
});
