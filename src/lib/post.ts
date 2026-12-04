/**
 * What a post is and how its date reads. This module stays free of the post glob so a component
 * can import it without pulling every compiled article into the client bundle.
 */
export type Post = {
	slug: string;
	title: string;
	date: string;
	tag: string;
	summary: string;
	minutes: number;
};

/** Dates are plain YYYY-MM-DD, read as UTC so the day never shifts by timezone. */
export function formatPostDate(date: string): string {
	return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC'
	});
}
