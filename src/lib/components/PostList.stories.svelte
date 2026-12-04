<script module lang="ts">
	import { expect } from 'storybook/test';
	import type { Post } from '#lib/posts.js';
	import preview from '../../../.storybook/preview';
	import PostList from './PostList.svelte';

	const { Story } = preview.meta({ component: PostList });

	const samplePosts: Post[] = [
		{
			slug: 'ses-sendrawemail',
			title: 'SES will send your bulk mail and refuse your receipts',
			date: '2026-12-01',
			tag: 'email',
			summary:
				'Simple content and raw MIME are two different IAM actions, so bulk went out while every transactional message carrying an inline logo was denied.',
			minutes: 2
		},
		{
			slug: 'never-move-a-virtualenv',
			title: 'Never move a Python virtualenv',
			date: '2026-11-29',
			tag: 'deploys',
			summary:
				'Its scripts hard code the interpreter path, so gunicorn exits 203 and the API answers 502 for as long as it takes you to read the unit file.',
			minutes: 2
		},
		{
			slug: 'pathspec-commits',
			title: 'A pathspec commit takes the whole file, not your hunks',
			date: '2026-11-28',
			tag: 'git',
			summary:
				'A formatting pre-commit hook restages whole files, so a partially staged file goes in whole.',
			minutes: 2
		}
	];
</script>

<!-- The index list, newest first: each row carries date, tag and reading time above the title. -->
<Story
	name="Default"
	args={{ posts: samplePosts }}
	play={async ({ canvas }) => {
		await expect(canvas.getByRole('link', { name: samplePosts[0].title })).toHaveAttribute(
			'href',
			`/p/${samplePosts[0].slug}`
		);
		await expect(canvas.getAllByRole('link')).toHaveLength(samplePosts.length);
	}}
/>

<!-- One post, which is what the list looks like on the day the blog launches. -->
<Story
	name="SinglePost"
	args={{ posts: samplePosts.slice(0, 1) }}
	play={async ({ canvas }) => {
		await expect(canvas.getAllByRole('link')).toHaveLength(1);
	}}
/>

<!-- Before anything is published: the empty state replaces the list entirely. -->
<Story
	name="Empty"
	args={{ posts: [] }}
	play={async ({ canvas }) => {
		await expect(canvas.getByText(/Nothing published yet/)).toBeVisible();
		await expect(canvas.queryAllByRole('link')).toHaveLength(0);
	}}
/>
