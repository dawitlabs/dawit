import {
	parseTrackingParams,
	stripTrackingParams,
	TRACKING_PARAM_NAMES,
	type TrackingParams
} from '#lib/url-params.js';

const STORAGE_KEY = 'attribution';

declare global {
	interface Navigator {
		readonly globalPrivacyControl?: boolean;
	}
}

/** Global Privacy Control and Do Not Track are honoured by not persisting; stripping still runs. */
function privacyOptOut(): boolean {
	return navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
}

function readAttribution(): TrackingParams {
	try {
		const stored = sessionStorage.getItem(STORAGE_KEY);
		return stored ? (JSON.parse(stored) as TrackingParams) : {};
	} catch {
		return {};
	}
}

/**
 * First touch wins: a campaign that brought someone in is not overwritten by a later internal
 * link. Returns the attribution for this session, and the cleaned URL when one needs writing back.
 */
export function captureAttribution(url: URL): { params: TrackingParams; cleaned: URL | null } {
	const found = parseTrackingParams(url);
	const arriving: TrackingParams = {};
	for (const name of TRACKING_PARAM_NAMES) {
		const value = found[name];
		if (value !== undefined) arriving[name] = value;
	}
	const params = { ...arriving, ...readAttribution() };

	if (!privacyOptOut() && Object.keys(params).length > 0) {
		try {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(params));
		} catch {
			// a full or blocked sessionStorage must not break the page
		}
	}

	const cleaned = stripTrackingParams(url);
	return { params, cleaned: cleaned.href === url.href ? null : cleaned };
}
