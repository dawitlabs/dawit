import { posts } from '#lib/posts.js';

/**
 * The list crosses to the browser as serialised data. Reading `posts` in the component instead
 * would make the compiled body of every article a static import of this page.
 */
export const load = () => ({ posts });
