// URL state (R13, R14, AE5): round trips, safe fallback, throttled writes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PUBLISHED } from '../src/lib/engine/design.js';
import { createUrlWriter, decodeDesign, encodeDesign } from '../src/lib/state/url.js';

const pub = () => structuredClone({ ...PUBLISHED, thresholds: [...PUBLISHED.thresholds], rates_ppm: [...PUBLISHED.rates_ppm], methods: [...PUBLISHED.methods] });

test('the published design is the empty query', () => {
	assert.equal(encodeDesign(pub()), '');
	assert.deepEqual(decodeDesign(''), { design: pub(), reason: null });
});

test('only changed values are written, after the version', () => {
	const d = pub();
	d.thresholds[0] = 6_000_000;
	d.methods[2] = 'retroactive';
	assert.equal(encodeDesign(d), 'v=1&t2=60000&m=rrr');
});

const examples = [
	['all incremental', (d) => { d.methods = ['incremental', 'incremental', 'incremental']; }],
	['every field changed', (d) => {
		d.thresholds = [1_000_000, 2_000_000, 69_990_000];
		d.rates_ppm = [0, 500, 100_000];
		d.methods = ['incremental', 'retroactive', 'retroactive'];
		d.growth_ppm = 30_000;
		d.hurdle_pct = 150;
	}],
	['rates one 0.05% step up', (d) => { d.rates_ppm = [18_000, 33_000, 53_000]; d.growth_ppm = 500; }]
];
for (const [name, change] of examples) {
	test(`round trip: ${name}`, () => {
		const d = pub();
		change(d);
		const { design, reason } = decodeDesign(encodeDesign(d));
		assert.equal(reason, null);
		assert.deepEqual(design, d);
		assert.equal(encodeDesign(design), encodeDesign(d));
	});
}

const broken = [
	['AE5: a rate of "abc"', 'v=1&r2=abc'],
	['thresholds out of order', 'v=1&t2=200000'],
	['a rate above 10%', 'v=1&r4=12'],
	['descending rates', 'v=1&r2=4'],
	['a threshold off the $100 step', 'v=1&t2=50750'],
	['a negative threshold', 'v=1&t2=-5'],
	['a bad method string', 'v=1&m=rrx'],
	['a fractional hurdle', 'v=1&h=113.5'],
	['an unknown version', 'v=9&t2=60000'],
	['no version', 't2=60000'],
	['a repeated key', 'v=1&t2=60000&t2=61000'],
	['an exponent', 'v=1&t2=6e4']
];
for (const [name, query] of broken) {
	test(`falls back to the published design, with a reason, on ${name}`, () => {
		const { design, reason } = decodeDesign(query);
		assert.deepEqual(design, pub());
		assert.match(reason, /published rules are shown/);
	});
}

test('unknown keys such as utm_source are ignored', () => {
	assert.deepEqual(decodeDesign('utm_source=x&v=1&h=120').design.hurdle_pct, 120);
	assert.equal(decodeDesign('utm_source=x').reason, null);
});

function fakeBrowser() {
	const calls = [];
	const timers = [];
	return {
		calls,
		timers,
		history: { state: null, replaceState: (_s, _t, url) => calls.push(url) },
		location: { pathname: '/', hash: '' },
		setTimer: (fn) => { timers.push(fn); return timers.length; },
		clearTimer: () => {}
	};
}

test('a 200-step drag writes the URL once per timer, and release writes the final design', () => {
	const b = fakeBrowser();
	const w = createUrlWriter(b);
	const d = pub();
	for (let i = 1; i <= 200; i++) {
		d.thresholds = [5_070_000 + i * 10_000, 16_380_000, 32_760_000];
		w.write(structuredClone(d));
	}
	assert.equal(b.calls.length, 0, 'nothing written mid-drag before the timer fires');
	assert.equal(b.timers.length, 1, 'one timer for the whole burst');
	w.flush();
	assert.equal(b.calls.length, 1);
	assert.deepEqual(decodeDesign(b.calls[0].slice(2)).design, d);
});

test('a throttled replaceState does not throw out of the writer', () => {
	const b = fakeBrowser();
	b.history.replaceState = () => { throw new Error('SecurityError: too many calls'); };
	const w = createUrlWriter(b);
	const warn = console.warn;
	console.warn = () => {};
	try {
		w.write(pub());
		assert.doesNotThrow(() => w.flush());
	} finally {
		console.warn = warn;
	}
});

test('a design lost to a throttled replaceState is written once the browser accepts writes again', () => {
	const b = fakeBrowser();
	let refuse = true;
	b.history.replaceState = (_s, _t, url) => {
		if (refuse) throw new Error('SecurityError: too many calls');
		b.calls.push(url);
	};
	const w = createUrlWriter(b);
	const warn = console.warn;
	console.warn = () => {};
	try {
		const d = { ...pub(), hurdle_pct: 101 };
		w.write(d);
		w.flush();
		assert.equal(b.calls.length, 0);
		assert.equal(b.timers.length, 2, 'the failed write re-arms the timer');
		refuse = false;
		b.timers[1]();
		assert.deepEqual(b.calls, ['/?v=1&h=101']);
	} finally {
		console.warn = warn;
	}
});

test('the timer path writes the pending design, and a later write arms a new timer', () => {
	const b = fakeBrowser();
	const w = createUrlWriter(b);
	w.write({ ...pub(), hurdle_pct: 101 });
	b.timers[0]();
	assert.deepEqual(b.calls, ['/?v=1&h=101']);
	w.write({ ...pub(), hurdle_pct: 102 });
	assert.equal(b.timers.length, 2, 'the timer was released after it fired');
	b.timers[1]();
	assert.deepEqual(b.calls, ['/?v=1&h=101', '/?v=1&h=102']);
	w.flush();
	assert.equal(b.calls.length, 2, 'flush with nothing pending writes nothing');
});

test('resetting writes the bare path', () => {
	const b = fakeBrowser();
	const w = createUrlWriter(b);
	w.write(pub());
	w.flush();
	assert.deepEqual(b.calls, ['/']);
});

test('U10: annual reset is p=a; thresholds are compared with the annual defaults (4x published)', () => {
	const d = { ...pub(), reset: 'annual', thresholds: [20_280_000, 65_520_000, 131_040_000] };
	assert.equal(encodeDesign(d), 'v=1&p=a');
	assert.deepEqual(decodeDesign('v=1&p=a'), { design: d, reason: null });
	const moved = { ...d, thresholds: [25_000_000, 65_520_000, 280_000_000] };
	assert.equal(encodeDesign(moved), 'v=1&p=a&t2=250000&t4=2800000');
	assert.deepEqual(decodeDesign(encodeDesign(moved)).design, moved);
});

test('U10: an unknown period, or an annual threshold in a quarterly link, falls back to published', () => {
	assert.match(decodeDesign('v=1&p=m').reason, /could not be read/);
	assert.match(decodeDesign('v=1&t4=2800000').reason, /outside the allowed range/);
});
