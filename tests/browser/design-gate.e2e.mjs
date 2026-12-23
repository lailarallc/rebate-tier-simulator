// Design gate (U6-U9, U11; R18-R22) on the built page, served with static/_headers applied, in
// headless Chromium. Run after `npm run build`: npm run test:browser
// Expected figures come from the engine in node, never typed.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { PUBLISHED } from '../../src/lib/engine/design.js';
import { verdict } from '../../src/lib/engine/payout.js';
import { INTRO, VERDICT_SENTENCE, annualUnanchored, formatCents } from '../../src/lib/copy.js';

const repo = fileURLToPath(new URL('../..', import.meta.url));
const BUILD = path.join(repo, 'build');
const OUT = path.join(repo, 'test-results');
const volumes = JSON.parse(fs.readFileSync(path.join(repo, 'src/lib/data/volumes.json'), 'utf8'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.json': 'application/json' };
const PUB = verdict(PUBLISHED, volumes);

function pagesHeaders() {
	const out = {};
	let inBlock = false;
	for (const line of fs.readFileSync(path.join(repo, 'static/_headers'), 'utf8').split(/\r?\n/)) {
		if (/^\S/.test(line) && !line.startsWith('#')) inBlock = line.trim() === '/*';
		else if (inBlock && /^\s+\S/.test(line)) {
			const i = line.indexOf(':');
			out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
		}
	}
	return out;
}

let server, port, browser;
const gate = {};
before(async () => {
	assert.ok(fs.existsSync(path.join(BUILD, 'index.html')), 'build/ is missing: run npm run build first');
	const headers = pagesHeaders();
	server = http.createServer((req, res) => {
		const u = new URL(req.url, 'http://x');
		let p = path.join(BUILD, decodeURIComponent(u.pathname));
		if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
		if (!p.startsWith(BUILD) || !fs.existsSync(p)) {
			res.writeHead(404);
			res.end();
			return;
		}
		res.writeHead(200, { ...headers, 'Content-Type': TYPES[path.extname(p)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
		fs.createReadStream(p).pipe(res);
	});
	await new Promise((r) => server.listen(0, '127.0.0.1', r));
	port = server.address().port;
	browser = await chromium.launch();
	fs.mkdirSync(OUT, { recursive: true });
});
after(async () => {
	fs.writeFileSync(path.join(OUT, 'design-gate.json'), JSON.stringify(gate, null, 2) + '\n');
	await browser?.close();
	server?.close();
});

async function open(query = '', viewport = { width: 1440, height: 900 }) {
	const context = await browser.newContext({ viewport, permissions: ['clipboard-read', 'clipboard-write'] });
	const page = await context.newPage();
	const problems = [];
	const requests = [];
	page.on('console', (m) => ['error', 'warning'].includes(m.type()) && problems.push(`${m.type()}: ${m.text()}`));
	page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
	page.on('request', (r) => requests.push(r.url()));
	const response = await page.goto(`http://127.0.0.1:${port}/${query}`, { waitUntil: 'networkidle' });
	await page.waitForFunction(() => document.querySelector('[data-total-cents]'));
	return { context, page, problems, requests, response };
}

const total = (page) => page.getAttribute('[data-total-cents]', 'data-total-cents').then(Number);
const delta = (page) => page.getAttribute('[data-total-cents]', 'data-delta-cents').then(Number);
async function setRange(page, id, value, commit = true) {
	await page.evaluate(
		([sel, v, c]) => {
			const el = document.querySelector(sel);
			el.value = String(v);
			el.dispatchEvent(new Event('input', { bubbles: true }));
			if (c) el.dispatchEvent(new Event('change', { bubbles: true }));
		},
		[`#${id}-range`, value, commit]
	);
}

test('launched: no noindex header or meta; canonical on the custom domain', async () => {
	const { context, page, response } = await open();
	assert.equal(response.headers()['x-robots-tag'], undefined);
	assert.equal(await page.$('meta[name="robots"]'), null);
	assert.equal(await page.getAttribute('link[rel="canonical"]', 'href'), 'https://thresholdmath.lailarallc.com/');
	await context.close();
});

test('published design: parity total, no change, engine counts, methods named (R7, R16, R18)', async () => {
	const { context, page, problems, requests } = await open();
	assert.equal(await total(page), 39_650_876);
	assert.equal(await page.textContent('[data-testid="total"]'), formatCents(39_650_876));
	assert.equal(await page.textContent('[data-testid="change"]'), 'Same as the published rules');
	assert.equal(await page.textContent('[data-testid="near"]'), `${PUB.nearCliffDistributors} of 20 distributors`);
	assert.equal(await page.textContent('[data-testid="top"]'), `${PUB.topTierDistributors} of 20 distributors`);
	assert.equal(await page.textContent('[data-testid="methods"]'), 'Tier 2 retroactive, Tier 3 retroactive, Tier 4 incremental');
	assert.deepEqual(problems, [], 'no console errors, CSP violations or page errors');
	assert.deepEqual(requests.filter((u) => !u.startsWith(`http://127.0.0.1:${port}/`)), [], 'no third-party request');
	gate.published = { totalCents: PUB.totalCents, near: PUB.nearCliffDistributors, top: PUB.topTierDistributors };
	await context.close();
});

for (const [name, viewport] of [['375', { width: 375, height: 812 }], ['1440', { width: 1440, height: 900 }]]) {
	test(`no sideways scroll at ${name}px; screenshot saved (R20)`, async () => {
		const { context, page } = await open('', viewport);
		const wide = await page.evaluate(() => {
			const vw = document.documentElement.clientWidth;
			const out = [];
			for (const el of document.querySelectorAll('body *')) {
				const r = el.getBoundingClientRect();
				if (r.width > 0 && (r.right > vw + 0.5 || r.left < -0.5) && getComputedStyle(el).position !== 'absolute') out.push(`${el.tagName}.${el.className}`);
			}
			return { doc: document.documentElement.scrollWidth - vw, out: out.slice(0, 5) };
		});
		assert.equal(wide.doc, 0, `page scrolls sideways by ${wide.doc}px`);
		assert.deepEqual(wide.out, []);
		// Sections scrolled to render as a visitor sees them; captured one by one.
		for (const id of ['members', 'cliff-map']) {
			await page.locator(`#${id}`).scrollIntoViewIfNeeded();
			await page.waitForTimeout(150);
			const box = await page.locator(`#${id}`).boundingBox();
			assert.ok(box && box.height > 300, `${id} renders when scrolled to`);
			await page.locator(`#${id}`).screenshot({ path: path.join(OUT, `${id}-${name}.png`) });
		}
		// Screenshot only: a full-page capture skips content-visibility: auto sections.
		await page.evaluate(() => document.querySelectorAll('.members, .cliff').forEach((el) => el.style.setProperty('content-visibility', 'visible')));
		await page.screenshot({ path: path.join(OUT, `page-${name}.png`), fullPage: true });
		await context.close();
	});
}

test('375px: every control, button, select and jump link is at least 44px tall (R19)', async () => {
	const { context, page } = await open('', { width: 375, height: 812 });
	const small = await page.evaluate(() =>
		[...document.querySelectorAll('main button, main input, main select, main nav a')]
			.map((el) => ({ el: el.id || el.getAttribute('aria-label') || el.textContent.trim().slice(0, 30), h: el.getBoundingClientRect().height, w: el.getBoundingClientRect().width }))
			.filter((x) => x.h < 44 || x.w < 44)
	);
	assert.deepEqual(small, []);
	await context.close();
});

test('AE4: dragging Tier 2 onto Tier 3 stops one step below it, with a note', async () => {
	const { context, page } = await open();
	await setRange(page, 't2', 16_380_000);
	assert.equal(await page.inputValue('#t2-range'), '16370000');
	assert.match(await page.textContent('main'), /Kept below the Tier 3 threshold\./);
	await context.close();
});

test('URL state: a change writes the URL; reopening it gives byte-identical output; Reset clears it (R13, R14, F2, F3)', async () => {
	const a = await open();
	await setRange(a.page, 't2', 6_000_000);
	await setRange(a.page, 'r4', 60_000);
	await a.page.click('.method-options button:text-is("Incremental") >> nth=0');
	await a.page.waitForTimeout(400);
	const url = new URL(a.page.url());
	assert.equal(url.search, '?v=1&t2=60000&r4=6.00&m=iri');
	const textA = await a.page.textContent('main');
	const b = await open(url.search);
	const c = await open(url.search);
	assert.equal(await b.page.textContent('main'), await c.page.textContent('main'));
	assert.equal(await b.page.textContent('main'), textA);
	await b.page.click('text=Reset to published rules');
	await b.page.waitForTimeout(400);
	assert.equal(new URL(b.page.url()).search, '');
	assert.equal(await total(b.page), 39_650_876);
	for (const x of [a, b, c]) await x.context.close();
});

test('AE5: an unreadable URL loads the published rules and says so', async () => {
	const { context, page } = await open('?v=1&r2=abc');
	assert.equal(await total(page), 39_650_876);
	assert.match(await page.textContent('main'), /published rules are shown/);
	await context.close();
});

test('member table: 20 rows; changes sum to the verdict change, year and each quarter (R8)', async () => {
	const { context, page } = await open('?v=1&t2=45000&t3=150000&r3=3.5&m=iri');
	const want = await delta(page);
	assert.notEqual(want, 0);
	const rows = await page.$$eval('tbody tr', (trs) => trs.map((t) => Number(t.dataset.deltaCents)));
	assert.equal(rows.length, 20);
	assert.equal(rows.reduce((s, x) => s + x, 0), want);
	let quarters = 0;
	for (const q of [1, 2, 3, 4]) {
		await page.click(`.members .scope button:text-is("Q${q}")`);
		quarters += await page.$$eval('tbody tr', (trs) => trs.reduce((s, t) => s + Number(t.dataset.deltaCents), 0));
	}
	assert.equal(quarters, want);
	await context.close();
});

test('member table at 640px stacks into labelled blocks, no sideways scroll, sort still works (R20)', async () => {
	const { context, page } = await open('?v=1&t2=45000', { width: 640, height: 900 });
	assert.equal(await page.$eval('tbody tr', (t) => getComputedStyle(t).display), 'block');
	assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0);
	await page.selectOption('.members select', 'name');
	const names = await page.$$eval('tbody th', (ths) => ths.map((t) => t.textContent));
	assert.deepEqual(names, [...names].sort((a, b) => a.localeCompare(b)));
	await context.close();
});

test('cliff map: marked distributors equal the engine per quarter, and move with a threshold (R9)', async () => {
	const { context, page } = await open();
	const counts = {};
	for (const q of [1, 2, 3, 4]) {
		await page.click(`.quarters button:text-is("Q${q}")`);
		const marked = await page.$$eval('g.row[data-near="true"]', (gs) => gs.map((g) => g.dataset.id).sort());
		const engine = PUB.members.filter((m) => m.quarters[q - 1].nearCliff).map((m) => m.id).sort();
		assert.deepEqual(marked, engine, `Q${q}`);
		counts[`Q${q}`] = engine.length;
	}
	gate.withinReachByQuarter = counts;
	await page.click('.quarters button:text-is("Q1")');
	const before = await page.getAttribute('line.threshold >> nth=0', 'x1');
	await setRange(page, 't2', 9_000_000);
	const after = await page.getAttribute('line.threshold >> nth=0', 'x1');
	assert.ok(Number(after) > Number(before), 'Tier 2 line moved right');
	const d = { ...PUBLISHED, thresholds: [9_000_000, ...PUBLISHED.thresholds.slice(1)] };
	const engine = verdict(d, volumes).members.filter((m) => m.quarters[0].nearCliff).map((m) => m.id).sort();
	assert.deepEqual(await page.$$eval('g.row[data-near="true"]', (gs) => gs.map((g) => g.dataset.id).sort()), engine);
	await context.close();
});

test('375px: while a control is used below the verdict, the one-line verdict is on screen and at most 56px (R19)', async () => {
	const { context, page } = await open('', { width: 375, height: 812 });
	await page.locator('#r3-range').scrollIntoViewIfNeeded();
	await setRange(page, 'r3', 40_000);
	await page.waitForTimeout(200);
	const bar = await page.$eval('.bar', (b) => {
		const r = b.getBoundingClientRect();
		return { visible: getComputedStyle(b).visibility === 'visible', top: r.top, h: r.height, text: b.textContent.trim() };
	});
	assert.ok(bar.visible, 'verdict bar visible');
	assert.ok(bar.h > 0 && bar.h <= 56, `bar height ${bar.h}`);
	assert.ok(bar.top >= 0 && bar.top < 200, `bar top ${bar.top}`);
	assert.match(bar.text, /^Pays /);
	gate.stickyBarHeight375 = bar.h;
	await page.screenshot({ path: path.join(OUT, 'drag-375.png') });
	await context.close();
});

test('accessibility: every focusable element has a name; the chart has a title; one h1 (R9 equivalent check)', async () => {
	const { context, page } = await open();
	const cdp = await context.newCDPSession(page);
	const { nodes } = await cdp.send('Accessibility.getFullAXTree');
	const unnamed = nodes.filter((n) => !n.ignored && n.properties?.some((p) => p.name === 'focusable' && p.value.value) && !(n.name?.value ?? '').trim());
	assert.deepEqual(unnamed.map((n) => n.role?.value), []);
	assert.equal(await page.$$eval('h1', (h) => h.length), 1);
	assert.ok((await page.textContent('#map-svg-title')).length > 0);
	await context.close();
});

test('performance: a scripted drag across Tier 2 updates every view under 100ms at 4x CPU throttle, 375x812 (R21, D10)', async () => {
	const { context, page } = await open('', { width: 375, height: 812 });
	const cdp = await context.newCDPSession(page);
	await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
	const result = await page.evaluate(async () => {
		const longTasks = [];
		const po = new PerformanceObserver((l) => l.getEntries().forEach((e) => longTasks.push(e.duration)));
		po.observe({ type: 'longtask', buffered: false });
		const el = document.querySelector('#t2-range');
		const times = [];
		const order = [];
		for (let i = 0; i < 40; i++) {
			const v = 4_000_000 + i * 50_000; // across the published Tier 2 threshold
			const t0 = performance.now();
			el.value = String(v);
			el.dispatchEvent(new Event('input', { bubbles: true }));
			await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
			times.push(performance.now() - t0);
			order.push(Math.round(performance.now() - t0));
		}
		po.disconnect();
		times.sort((a, b) => a - b);
		return { p50: times[20], p95: times[37], max: times[39], longTasks, inOrder: order };
	});
	gate.drag4x = result;
	assert.ok(result.max < 100, `slowest update ${result.max.toFixed(1)}ms`);
	await context.close();
});

test('owner copy renders verbatim; no placeholder remains', async () => {
	const { context, page } = await open();
	const text = await page.textContent('main');
	assert.ok(text.includes(INTRO), 'intro');
	assert.ok(text.includes(VERDICT_SENTENCE), 'verdict sentence');
	assert.equal(text.match(/\[MAX:[^\]]*\]/g), null);
	assert.match(text, /What the Sources Say/);
	await context.close();
});

test('U10: annual reset scores the year, says it is unanchored, hides quarters, and toggles back to parity', async () => {
	const { context, page, problems } = await open();
	await page.click('button[role="radio"]:text-is("Annual")');
	await page.waitForTimeout(400);
	const annual = { ...PUBLISHED, reset: 'annual', thresholds: PUBLISHED.thresholds.map((t) => t * 4) };
	const want = verdict(annual, volumes);
	assert.equal(new URL(page.url()).search, '?v=1&p=a');
	assert.equal(await total(page), want.totalCents);
	assert.equal(await delta(page), want.deltaCents);
	assert.equal(await page.textContent('[data-testid="annual-note"]'), annualUnanchored);
	assert.match(await page.textContent('main'), /Thresholds multiplied by four to count a full year of volume\./);
	assert.equal(await page.inputValue('#t2-range'), String(PUBLISHED.thresholds[0] * 4));
	assert.equal(await page.$$eval('.quarters, .members .scope', (els) => els.length), 0, 'quarter pickers hidden');
	const rows = await page.$$eval('tbody tr', (trs) => trs.map((t) => Number(t.dataset.deltaCents)));
	assert.equal(rows.reduce((s, x) => s + x, 0), want.deltaCents);
	const marked = await page.$$eval('g.row[data-near="true"]', (gs) => gs.map((g) => g.dataset.id).sort());
	assert.deepEqual(marked, want.members.filter((m) => m.year.nearCliff).map((m) => m.id).sort());
	gate.annualDefault = { totalCents: want.totalCents, deltaCents: want.deltaCents, near: want.nearCliffDistributors, top: want.topTierDistributors };
	await page.screenshot({ path: path.join(OUT, 'annual-1440.png'), fullPage: false });
	const reopened = await open('?v=1&p=a');
	assert.equal(await total(reopened.page), want.totalCents);
	await reopened.context.close();
	await page.click('button[role="radio"]:has-text("Quarterly")');
	await page.waitForTimeout(400);
	assert.equal(new URL(page.url()).search, '');
	assert.equal(await total(page), 39_650_876);
	assert.deepEqual(problems, []);
	await context.close();
});
