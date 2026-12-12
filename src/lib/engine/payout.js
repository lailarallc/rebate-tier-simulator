// Payout arithmetic, docs/RULES.md section 1, and the verdict figures (sections 4 to 6).
// Pure functions: no DOM, no I/O. Views read results from here and never compute.
import { PUBLISHED, validateDesign } from './design.js';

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
	if (!q.enrolled) return { quarter: q.quarter, volume: v, tier, payout: 0, nearCliff: false };
	const payout = rulePays(tier, v, d) + growthPays(v, q.baseline_cents, d);
	const nearCliff = d.thresholds.some((t) => withinReach(v, t));
	return { quarter: q.quarter, volume: v, tier, payout, nearCliff };
}

/** Every distributor under a design: per-quarter results and a full-year total. */
export function scoreDesign(d, volumes) {
	assertValid(d);
	let total = 0;
	const members = volumes.distributors.map((m) => {
		const quarters = m.quarters.map((q) => evaluate(q, d));
		const memberTotal = quarters.reduce((s, q) => s + q.payout, 0);
		total += memberTotal;
		return { id: m.id, name: m.name, quarters, total: memberTotal };
	});
	return { members, total };
}

/** The verdict line's figures: payout, near-cliff and top-tier counts, delta against published. */
export function verdict(d, volumes) {
	const current = scoreDesign(d, volumes);
	const published = scoreDesign(PUBLISHED, volumes);
	const enrolledQuarters = (m, src) =>
		m.quarters.filter((_, i) => volumes.distributors[src].quarters[i].enrolled);
	let nearCliffDistributors = 0;
	let topTierDistributors = 0;
	current.members.forEach((m, i) => {
		const qs = enrolledQuarters(m, i);
		if (qs.some((q) => q.nearCliff)) nearCliffDistributors++;
		if (qs.some((q) => q.tier === 4)) topTierDistributors++;
	});
	return {
		totalCents: current.total,
		publishedTotalCents: published.total,
		deltaCents: current.total - published.total,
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
			publishedQuarters: published.members[i].quarters
		}))
	};
}
