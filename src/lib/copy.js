// Every visitor-facing string that depends on a figure. Figures come from the engine; this module
// only formats them. Pre-registered in tests/copy.test.mjs (RULES section 9).

// Owner copy, verbatim (2026-12-12). Not edited here.
export const INTRO =
	'Galewick Climate Systems pays 20 distributors a tiered volume rebate. Below are its published rules and its 2025 purchases, both invented for this site. Drag a threshold or a rate and watch what the program pays, who gets it, and who ends up one good quarter short of the next tier.';
export const VERDICT_SENTENCE =
	'A threshold does two jobs at once. It sets what the program pays, and it decides who is close enough to the next tier to chase it. The two numbers below are the second job.';

export const annualUnanchored = 'Annual reset has no published figure to check against. Galewick resets every quarter.';

export function topTierLabel(reset) {
	return reset === 'annual' ? 'Reach Tier 4 on the year' : 'Reach Tier 4 in at least one quarter';
}

const DOLLAR = '$';
const group = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** Cents to "$1,234.56"; negatives as "-$1,234.56" (hyphen-minus, never a dash character). */
export function formatCents(cents) {
	const sign = cents < 0 ? '-' : '';
	const abs = Math.abs(cents);
	return `${sign}${DOLLAR}${group(Math.floor(abs / 100))}.${String(abs % 100).padStart(2, '0')}`;
}

export function formatSignedCents(cents) {
	return cents > 0 ? `+${formatCents(cents)}` : formatCents(cents);
}

/** Whole-dollar amounts such as thresholds: "$50,700". */
export function formatDollars(cents) {
	return cents % 100 === 0 ? `${DOLLAR}${group(cents / 100)}` : formatCents(cents);
}

/** Chart axis: "$0", "$50.7K", "$350K", "$1.2M". */
export function formatCompact(cents) {
	const dollars = cents / 100;
	const trim = (x) => String(Math.round(x * 10) / 10);
	if (Math.abs(dollars) >= 1_000_000) return `${DOLLAR}${trim(dollars / 1_000_000)}M`;
	if (Math.abs(dollars) >= 1_000) return `${DOLLAR}${trim(dollars / 1_000)}K`;
	return `${DOLLAR}${Math.round(dollars)}`;
}

/** Millionths to "1.75%". */
export function formatRate(ppm) {
	return `${Math.floor(ppm / 10_000)}.${String(Math.floor((ppm % 10_000) / 100)).padStart(2, '0')}%`;
}

export function changeLine(delta) {
	if (delta === 0) return 'Same as the published rules';
	if (delta > 0) return `${formatSignedCents(delta)} more than the published rules`;
	return `${formatCents(-delta)} less than the published rules`;
}

export function withinReachLine(n, of) {
	return n === 0 ? 'No distributor is within reach of a threshold' : `${n} of ${of} distributors`;
}

export function topTierLine(n, of) {
	return n === 0 ? 'No distributor reaches Tier 4' : `${n} of ${of} distributors`;
}

const plural = (n) => (n === 1 ? '1 distributor' : `${n} distributors`);

/** Who gains against the published rules, and what that adds to the payout. */
export function gainLine(n, cents) {
	return n === 0 ? 'No distributor gains' : `${plural(n)}, ${formatSignedCents(cents)} in all`;
}

/** Who loses against the published rules, and what that takes off the payout. */
export function loseLine(n, cents) {
	return n === 0 ? 'No distributor loses' : `${plural(n)}, ${formatCents(-cents)} in all`;
}

export function unchangedLine(n, of) {
	return n === of ? `All ${of} distributors` : `${n} of ${of} distributors`;
}

// Shown until a rule is moved: with nothing changed there is no one to count.
export const GAIN_LOSE_PROMPT =
	'Move a threshold or a rate, and this line counts who is paid more, who is paid less, and what the move costs.';

export function methodLine(methods) {
	return methods.map((m, i) => `Tier ${i + 2} ${m}`).join(', ');
}

export function compactVerdict(v) {
	const change = v.deltaCents === 0 ? 'same as published' : `${formatSignedCents(v.deltaCents)} against published`;
	const annual = v.reset === 'annual' ? ' · annual reset' : '';
	return `Pays ${formatCents(v.totalCents)} · ${change} · ${v.nearCliffDistributors} within reach · ${v.topTierDistributors} at Tier 4${annual}`;
}

export const notes = Object.freeze({
	thresholdBelow: (k) => `Kept below the Tier ${k} threshold.`,
	thresholdAbove: (k) => `Kept above the Tier ${k} threshold.`,
	rateAtMost: (k) => `Kept at or below the Tier ${k} rate.`,
	rateAtLeast: (k) => `Kept at or above the Tier ${k} rate.`,
	range: (min, max) => `Allowed range is ${min} to ${max}.`,
	typeDollars: 'Type a dollar amount, such as 50700.',
	typePercent: 'Type a percent, such as 1.75.',
	typeWhole: 'Type a whole percent, such as 113.',
	toAnnual: 'Thresholds multiplied by four to count a full year of volume.',
	toQuarterly: 'Thresholds divided by four to count one quarter of volume.'
});
