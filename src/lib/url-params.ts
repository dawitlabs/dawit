export const CATEGORIES = [
	'campaign',
	'advertising',
	'referral',
	'content',
	'newsletter',
	'experiment',
	'navigation',
	'presentation'
] as const;

export type Category = (typeof CATEGORIES)[number];

type Rule = {
	category: Category;
	kind: 'token' | 'text' | 'int';
	max: number;
	lower?: boolean;
};

/**
 * Click identifiers are case sensitive and are never lowercased. Everything else that names a
 * source, channel or surface is, so `Google` and `google` do not become two rows downstream.
 */
export const PARAMS = {
	utm_source: { category: 'campaign', kind: 'token', max: 128, lower: true },
	utm_medium: { category: 'campaign', kind: 'token', max: 128, lower: true },
	utm_campaign: { category: 'campaign', kind: 'text', max: 200, lower: true },
	utm_id: { category: 'campaign', kind: 'token', max: 128 },
	utm_term: { category: 'campaign', kind: 'text', max: 200, lower: true },
	utm_content: { category: 'campaign', kind: 'token', max: 128, lower: true },
	utm_source_platform: { category: 'campaign', kind: 'token', max: 128, lower: true },
	utm_creative_format: { category: 'campaign', kind: 'token', max: 128, lower: true },
	utm_marketing_tactic: { category: 'campaign', kind: 'token', max: 128, lower: true },
	campaign_group: { category: 'campaign', kind: 'token', max: 128, lower: true },

	gclid: { category: 'advertising', kind: 'token', max: 512 },
	gbraid: { category: 'advertising', kind: 'token', max: 512 },
	wbraid: { category: 'advertising', kind: 'token', max: 512 },
	fbclid: { category: 'advertising', kind: 'token', max: 512 },
	msclkid: { category: 'advertising', kind: 'token', max: 512 },
	ttclid: { category: 'advertising', kind: 'token', max: 512 },
	ad_id: { category: 'advertising', kind: 'token', max: 128 },
	adset_id: { category: 'advertising', kind: 'token', max: 128 },
	creative_id: { category: 'advertising', kind: 'token', max: 128 },
	placement: { category: 'advertising', kind: 'token', max: 128, lower: true },

	ref: { category: 'referral', kind: 'token', max: 128, lower: true },
	ref_id: { category: 'referral', kind: 'token', max: 128 },
	partner_id: { category: 'referral', kind: 'token', max: 128 },
	affiliate_id: { category: 'referral', kind: 'token', max: 128 },
	share_id: { category: 'referral', kind: 'token', max: 128 },
	share_channel: { category: 'referral', kind: 'token', max: 64, lower: true },
	ref_campaign: { category: 'referral', kind: 'token', max: 128, lower: true },

	content_id: { category: 'content', kind: 'token', max: 128 },
	content_version: { category: 'content', kind: 'token', max: 64 },
	collection_id: { category: 'content', kind: 'token', max: 128 },
	series_id: { category: 'content', kind: 'token', max: 128 },
	recommendation_id: { category: 'content', kind: 'token', max: 128 },
	content_position: { category: 'content', kind: 'int', max: 6 },
	content_source: { category: 'content', kind: 'token', max: 64, lower: true },

	newsletter_id: { category: 'newsletter', kind: 'token', max: 128 },
	edition_id: { category: 'newsletter', kind: 'token', max: 128 },
	email_campaign: { category: 'newsletter', kind: 'token', max: 128, lower: true },
	email_variant: { category: 'newsletter', kind: 'token', max: 64, lower: true },
	email_link_id: { category: 'newsletter', kind: 'token', max: 128 },

	experiment_id: { category: 'experiment', kind: 'token', max: 128 },
	variant: { category: 'experiment', kind: 'token', max: 64, lower: true },
	cohort: { category: 'experiment', kind: 'token', max: 64, lower: true },
	feature: { category: 'experiment', kind: 'token', max: 128, lower: true },
	layout: { category: 'experiment', kind: 'token', max: 64, lower: true },

	link_id: { category: 'navigation', kind: 'token', max: 128 },
	entry_point: { category: 'navigation', kind: 'token', max: 64, lower: true },
	from: { category: 'navigation', kind: 'token', max: 128, lower: true },
	component: { category: 'navigation', kind: 'token', max: 64, lower: true },
	position: { category: 'navigation', kind: 'int', max: 6 },
	surface: { category: 'navigation', kind: 'token', max: 64, lower: true },

	lang: { category: 'presentation', kind: 'token', max: 12, lower: true },
	theme: { category: 'presentation', kind: 'token', max: 32, lower: true },
	view: { category: 'presentation', kind: 'token', max: 32, lower: true },
	mode: { category: 'presentation', kind: 'token', max: 32, lower: true },
	highlight: { category: 'presentation', kind: 'token', max: 128 }
} as const satisfies Record<string, Rule>;

export type ParamName = keyof typeof PARAMS;
export type TrackingParams = Partial<Record<ParamName, string>>;

export const PARAM_NAMES = Object.keys(PARAMS) as ParamName[];

/**
 * Presentation parameters change what the page renders, so they stay in the address bar and are
 * read from there. Every other category is attribution: captured once, then stripped.
 */
export const TRACKING_PARAM_NAMES = PARAM_NAMES.filter(
	(name) => PARAMS[name].category !== 'presentation'
);

const TOKEN = /^[\w.:-]+$/;
// rejecting control characters is the point of this pattern
// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f]/;

function normalize(raw: string, rule: Rule): string | null {
	const trimmed = raw.trim();
	if (!trimmed || trimmed.length > rule.max) return null;
	if (CONTROL.test(trimmed)) return null;
	if (rule.kind === 'token' && !TOKEN.test(trimmed)) return null;
	if (rule.kind === 'int' && !/^\d+$/.test(trimmed)) return null;
	return rule.lower ? trimmed.toLowerCase() : trimmed;
}

/** Reads only names in the registry, so an unknown or malformed parameter is dropped, never echoed. */
export function parseTrackingParams(url: URL): TrackingParams {
	const found: TrackingParams = {};
	for (const name of PARAM_NAMES) {
		const raw = url.searchParams.get(name);
		if (raw === null) continue;
		const value = normalize(raw, PARAMS[name]);
		if (value !== null) found[name] = value;
	}
	return found;
}

/**
 * Attaches only the parameters given, never the whole registry, and rejects a value the parser
 * would later drop so a bad campaign link fails at the call site rather than silently downstream.
 */
export function buildTrackedUrl(base: string | URL, params: TrackingParams): string {
	const url = new URL(base);
	for (const name of PARAM_NAMES) {
		const value = params[name];
		if (value === undefined) continue;
		const normalized = normalize(value, PARAMS[name]);
		if (normalized === null) throw new Error(`Invalid value for URL parameter "${name}"`);
		url.searchParams.set(name, normalized);
	}
	return url.toString();
}

/** Removes only the parameters this registry owns; anything else in the query string is left alone. */
export function stripTrackingParams(url: URL): URL {
	const cleaned = new URL(url);
	for (const name of TRACKING_PARAM_NAMES) cleaned.searchParams.delete(name);
	return cleaned;
}
