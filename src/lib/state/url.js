// The design in the URL (R13, R14). Encode and decode are pure; the writer touches history only
// through what it is given, so node tests can drive it.
//
// Format, version 1: ?v=1&t2=50700&t3=163800&t4=327600&r2=1.75&r3=3.25&r4=5.25&m=rri&g=0.75&h=113
// Thresholds in whole dollars, rates in percent, m = one letter per tier (r retroactive,
// i incremental). Only values that differ from the published design are written; the published
// design is the empty query. Unknown keys (e.g. utm_*) are ignored.
// Annual reset (U10) adds p=a; its thresholds are then compared with the annual defaults, four
// times the published quarterly ones, so the annual default is ?v=1&p=a.
import { PUBLISHED, clonePublished, formatRatePct, parseRatePct, validateDesign } from '../engine/design.js';

export const VERSION = '1';
const DESIGN_KEYS = ['p', 't2', 't3', 't4', 'r2', 'r3', 'r4', 'm', 'g', 'h'];
const annualDefaults = () => PUBLISHED.thresholds.map((t) => t * 4);
const METHOD_LETTER = { retroactive: 'r', incremental: 'i' };
const LETTER_METHOD = { r: 'retroactive', i: 'incremental' };


/** Design -> query string without the leading '?'. Published design -> ''. Deterministic order. */
export function encodeDesign(d) {
	const pairs = [];
	const annual = d.reset === 'annual';
	if (annual) pairs.push(['p', 'a']);
	const base = annual ? annualDefaults() : PUBLISHED.thresholds;
	d.thresholds.forEach((t, i) => {
		if (t !== base[i]) pairs.push([`t${i + 2}`, String(t / 100)]);
	});
	d.rates_ppm.forEach((r, i) => {
		if (r !== PUBLISHED.rates_ppm[i]) pairs.push([`r${i + 2}`, formatRatePct(r)]);
	});
	const m = d.methods.map((x) => METHOD_LETTER[x]).join('');
	if (m !== PUBLISHED.methods.map((x) => METHOD_LETTER[x]).join('')) pairs.push(['m', m]);
	if (d.growth_ppm !== PUBLISHED.growth_ppm) pairs.push(['g', formatRatePct(d.growth_ppm)]);
	if (d.hurdle_pct !== PUBLISHED.hurdle_pct) pairs.push(['h', String(d.hurdle_pct)]);
	if (pairs.length === 0) return '';
	return [['v', VERSION], ...pairs].map(([k, v]) => `${k}=${v}`).join('&');
}

/**
 * Query string -> { design, reason }. reason is null when the URL was used as given, or a short
 * sentence when the published design was loaded instead. Never throws.
 */
export function decodeDesign(search) {
	const fallback = (reason) => ({ design: clonePublished(), reason });
	let params;
	try {
		params = new URLSearchParams(search);
	} catch {
		return fallback('The link could not be read, so the published rules are shown.');
	}
	const present = DESIGN_KEYS.filter((k) => params.has(k));
	if (present.length === 0) return { design: clonePublished(), reason: null };
	if (params.get('v') !== VERSION || params.getAll('v').length !== 1) {
		return fallback('The link is from a different version of this tool, so the published rules are shown.');
	}
	if (present.some((k) => params.getAll(k).length > 1)) {
		return fallback('The link repeats a setting, so the published rules are shown.');
	}
	const d = clonePublished();
	try {
		if (params.has('p')) {
			if (params.get('p') !== 'a') throw new Error();
			d.reset = 'annual';
			d.thresholds = annualDefaults();
		}
		for (let k = 2; k <= 4; k++) {
			if (params.has(`t${k}`)) {
				const raw = params.get(`t${k}`);
				if (!/^\d{1,7}$/.test(raw)) throw new Error();
				d.thresholds[k - 2] = Number(raw) * 100;
			}
			if (params.has(`r${k}`)) d.rates_ppm[k - 2] = parseRatePct(params.get(`r${k}`));
		}
		if (params.has('m')) {
			const m = params.get('m');
			if (!/^[ri]{3}$/.test(m)) throw new Error();
			d.methods = [...m].map((c) => LETTER_METHOD[c]);
		}
		if (params.has('g')) d.growth_ppm = parseRatePct(params.get('g'));
		if (params.has('h')) {
			const h = params.get('h');
			if (!/^\d{1,3}$/.test(h)) throw new Error();
			d.hurdle_pct = Number(h);
		}
	} catch {
		return fallback('A setting in the link could not be read, so the published rules are shown.');
	}
	if (!validateDesign(d).ok) {
		return fallback('The link holds a design outside the allowed range, so the published rules are shown.');
	}
	return { design: d, reason: null };
}

/**
 * Writes the design to the address bar without adding history entries. Call write(design) on every
 * change and flush() on a control's change event (release). Writes at most once per delayMs while
 * dragging: Safari throws after 100 replaceState calls in 30 seconds.
 */
export function createUrlWriter({ history, location, delayMs = 250, setTimer = setTimeout, clearTimer = clearTimeout }) {
	let pending = null;
	let timer = null;
	const commit = () => {
		timer = null;
		if (pending === null) return;
		const design = pending;
		const query = encodeDesign(design);
		pending = null;
		const url = `${location.pathname}${query ? `?${query}` : ''}${location.hash}`;
		try {
			history.replaceState(history.state, '', url);
		} catch (err) {
			// A throttled write leaves the previous URL in place. Keep the design and retry after the delay,
			// unless a newer write has arrived meanwhile.
			console.warn('URL not updated', err);
			if (pending === null) pending = design;
			if (timer === null) timer = setTimer(commit, delayMs);
		}
	};
	return {
		write(design) {
			pending = design;
			if (timer === null) timer = setTimer(commit, delayMs);
		},
		flush() {
			if (timer !== null) clearTimer(timer);
			commit();
		}
	};
}
