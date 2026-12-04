/** What a result carries once its data has been fetched from the index. */
export type SearchResult = {
	url: string;
	title: string;
	tag?: string;
	excerpt: string;
};

type PagefindData = {
	url: string;
	excerpt: string;
	meta?: Record<string, string>;
	filters?: Record<string, string[]>;
};

type PagefindModule = {
	init: () => Promise<void>;
	search: (
		term: string | null,
		options?: { sort?: Record<string, 'asc' | 'desc'> }
	) => Promise<{ results: Array<{ data: () => Promise<PagefindData> }> }>;
};

/**
 * The index is written into the built site by `pagefind` after `vite build`, so it is a file on
 * the deployed origin rather than a module vite can resolve. Importing a variable rather than a
 * literal, with the ignore comment, is what keeps vite from trying to bundle it at build time.
 *
 * The path is absolute because the publication is served from the root of its own domain; it
 * would need the base path otherwise, which `$app/paths` can only give for files in `static`.
 */
const INDEX_URL = '/pagefind/pagefind.js';

let loading: Promise<PagefindModule> | undefined;

export function loadPagefind(): Promise<PagefindModule> {
	loading ??= import(/* @vite-ignore */ INDEX_URL)
		.then(async (module: PagefindModule) => {
			await module.init();
			return module;
		})
		.catch((error: unknown) => {
			// a dropped request must not leave the reader with a search that can never load again
			loading = undefined;
			throw error;
		});
	return loading;
}

/**
 * The indexer reads the files it finds on disk, so every url it returns ends in `.html`, while the
 * site's own routes do not.
 */
export function toRoute(url: string): string {
	return url.replace(/\.html$/, '').replace(/\/index$/, '/');
}

/**
 * With a term, the indexer's excerpt is the match in its own context, with the words that matched
 * marked. Without one it is simply the opening of the page, which for an article is its own title
 * again, so the article's summary is what a reader should read instead.
 */
export function toResult(data: PagefindData, searched: boolean): SearchResult {
	return {
		url: toRoute(data.url),
		title: data.meta?.title ?? toRoute(data.url),
		tag: data.filters?.tag?.[0],
		excerpt: searched ? data.excerpt : (data.meta?.summary ?? '')
	};
}

/**
 * `null` asks the index for everything, which is the list a reader sees before they type: the
 * writing, newest first. A page with no date, such as About, carries no sort key and so is not in
 * that list, which is the right answer for a list of the writing.
 */
export async function searchPosts(term: string, limit = 8): Promise<SearchResult[]> {
	const pagefind = await loadPagefind();
	const searched = term.trim() !== '';
	const { results } = searched
		? await pagefind.search(term)
		: await pagefind.search(null, { sort: { date: 'desc' } });
	const data = await Promise.all(results.slice(0, limit).map((result) => result.data()));
	return data.map((entry) => toResult(entry, searched));
}
