// Payout arithmetic, docs/RULES.md section 1, and the verdict figures (sections 4 to 6).
// Pure functions: no DOM, no I/O. Views read results from here and never compute.
import { PUBLISHED, resetOf, validateDesign } from './design.js';

const MILLION = 1_000_000;

/** Python's a // b for integers, exact for |a| < 2^53. */
export function floorDiv(a, b) {
	if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
		throw new RangeError(`floorDiv needs safe integers, got ${a} / ${b}`);
	}
	const r = ((a % b) + b) % b;
	return (a - r) / b;
}

const applyRate = (cents, ppm) => floorDiv(cents * ppm, MILLION);

/** Highest tier k (1..4) with v >= T_k; T_1 = 0. */
export function tierOf(v, d) {
	let tier = 1;
	for (let k = 2; k <= 4; k++) if (v >= d.thresholds[k - 2]) tier = k;
	return tier;
}

/** P_k(x): what tier k's own rate and method pay at volume x. */
export function rulePays(k, x, d) {
	if (k === 1) return 0;
	const rate = d.rates_ppm[k - 2];
	if (d.methods[k - 2] === 'retroactive') return applyRate(x, rate);
	const t = d.thresholds[k - 2];
	return rulePays(k - 1, t, d) + applyRate(x - t, rate);
}

export function growthPays(v, baseline, d) {
	if (!baseline || baseline <= 0) return 0;
	return v * 100 >= baseline * d.hurdle_pct ? applyRate(v, d.growth_ppm) : 0;
}

/** Within reach of threshold T: v >= 90% of T and v < T (RULES section 4). */
export const withinReach = (v, t) => v * 10 >= t * 9 && v < t;

/** The threshold v is within reach of, if any. Ranges cannot overlap: T_{k+1} > T_k > v. */
function reachOf(v, d) {
	for (let k = 2; k <= 4; k++) {
		const t = d.thresholds[k - 2];
		if (withinReach(v, t)) return { tier: k, threshold: t, shortfall: t - v };
	}
	return null;
}

/** What crossing tier k's threshold adds: P_k(T_k) minus what the tier below pays one cent short. */
export function jumpAt(k, d) {
	assertValid(d);
	const t = d.thresholds[k - 2];
	return rulePays(k, t, d) - rulePays(k - 1, t - 1, d);
}

function assertValid(d) {
	const check = validateDesign(d);
	if (!check.ok) throw new Error(`invalid design: ${check.reason}`);
}

/** One distributor-quarter: tier, payout, and whether it sits within reach of any threshold. */
export function quarterResult(q, d) {
	assertValid(d);
	return evaluate(q, d);
}

function evaluate(q, d) {
	const v = q.volume_cents;
	const tier = tierOf(v, d);
	if (!q.enrolled) return { quarter: q.quarter, volume: v, tier, payout: 0, nearCliff: false, reach: null };
	const payout = rulePays(tier, v, d) + growthPays(v, q.baseline_cents, d);
	const reach = reachOf(v, d);
	return { quarter: q.quarter, volume: v, tier, payout, nearCliff: reach !== null, reach };
}

/**
 * RULES section 8: the four quarters as one period. No growth unless every quarter has a baseline;
 * enrolled only if enrolled in all four.
 */
function yearOf(m) {
	const baselines = m.quarters.map((q) => q.baseline_cents);
	return {
		quarter: 0,
		volume_cents: m.quarters.reduce((s, q) => s + q.volume_cents, 0),
		baseline_cents: baselines.every((b) => b > 0) ? baselines.reduce((s, b) => s + b, 0) : null,
		enrolled: m.quarters.every((q) => q.enrolled)
	};
}

/**
 * Every distributor under a design. Quarterly reset: per-quarter results, `year` null. Annual
 * reset: one `year` result, `quarters` null.
 */
export function scoreDesign(d, volumes) {
	assertValid(d);
	let total = 0;
	const annual = resetOf(d) === 'annual';
	const members = volumes.distributors.map((m) => {
		if (annual) {
			const y = yearOf(m);
			const year = evaluate(y, d);
			total += year.payout;
			return { id: m.id, name: m.name, quarters: null, year, enrolledAllYear: y.enrolled, total: year.payout };
		}
		const quarters = m.quarters.map((q) => evaluate(q, d));
		const memberTotal = quarters.reduce((s, q) => s + q.payout, 0);
		total += memberTotal;
		return { id: m.id, name: m.name, quarters, year: null, total: memberTotal };
	});
	return { members, total };
}

// The published design never changes, so its score is kept per volumes object; a drag rescoring
// only the current design halves the arithmetic.
const publishedScores = new WeakMap();
function publishedScore(volumes) {
	if (!publishedScores.has(volumes)) publishedScores.set(volumes, scoreDesign(PUBLISHED, volumes));
	return publishedScores.get(volumes);
}

/** The verdict line's figures: payout, near-cliff and top-tier counts, delta against published. */
export function verdict(d, volumes) {
	const current = scoreDesign(d, volumes);
	const published = publishedScore(volumes);
	const enrolledQuarters = (m, src) =>
		m.quarters.filter((_, i) => volumes.distributors[src].quarters[i].enrolled);
	let nearCliffDistributors = 0;
	let topTierDistributors = 0;
	current.members.forEach((m, i) => {
		const qs = m.year ? (m.enrolledAllYear ? [m.year] : []) : enrolledQuarters(m, i);
		if (qs.some((q) => q.nearCliff)) nearCliffDistributors++;
		if (qs.some((q) => q.tier === 4)) topTierDistributors++;
	});
	// Who gains and who loses against the published rules, and by how much in all. The two sums,
	// gain less loss, are the change in what the program pays.
	const deltas = current.members.map((m, i) => m.total - published.members[i].total);
	const up = deltas.filter((x) => x > 0);
	const down = deltas.filter((x) => x < 0);
	return {
		totalCents: current.total,
		publishedTotalCents: published.total,
		deltaCents: current.total - published.total,
		gainers: up.length,
		gainCents: up.reduce((s, x) => s + x, 0),
		losers: down.length,
		lossCents: down.reduce((s, x) => s - x, 0),
		unchanged: deltas.length - up.length - down.length,
		reset: resetOf(d),
		distributors: current.members.length,
		nearCliffDistributors,
		topTierDistributors,
		members: current.members.map((m, i) => ({
			id: m.id,
			name: m.name,
			totalCents: m.total,
			publishedTotalCents: published.members[i].total,
			deltaCents: m.total - published.members[i].total,
			quarters: m.quarters,
			year: m.year,
			publishedQuarters: published.members[i].quarters
		}))
	};
}
