<script module lang="ts">
	import { expect } from 'storybook/test';
	import preview from '../../../.storybook/preview';
	import Pre from './Pre.svelte';

	const { Story } = preview.meta({ component: Pre });

	const shell = '$ systemctl status app\nActive: failed (Result: exit-code)\n';
	const script = 'ln -sfn /opt/app/releases/$rev /opt/app/current\n';
</script>

<!-- The fence as a reader meets it: a title above the code, a caption below it, and a button that
	 names what it copies. The highlighter writes the spans inside at build time. -->
<Story
	name="Default"
	args={{
		code: script,
		lang: 'bash',
		title: 'deploy.sh',
		caption: 'The symlink is the only thing that moves.'
	}}
	play={async ({ canvas }) => {
		const button = canvas.getByRole('button', { name: 'Copy code of deploy.sh' });
		await expect(button).toHaveAttribute('data-state', '');
		await expect(canvas.getByText('deploy.sh')).toBeVisible();
	}}
>
	{#snippet template(args)}
		<Pre {...args}>
			<pre class="twinkleplop language-bash"><code
					><span class="l"
						><span class="tok function">ln</span> <span class="tok operator">-sfn</span>
						<span class="tok string">/opt/app/releases/$rev</span>
						<span class="tok string">/opt/app/current</span></span
					></code
				></pre>
		</Pre>
	{/snippet}
</Story>

<!-- A press copies the code and the button says so, then goes back to offering it. The live region
	 beside it carries the same news to a screen reader. -->
<Story
	name="Copied"
	args={{ code: shell, lang: 'shellsession' }}
	play={async ({ canvas, userEvent }) => {
		const button = canvas.getByRole('button', { name: 'Copy code' });
		await userEvent.click(button);
		await expect(button).toHaveAttribute('data-state', 'copied');
		await expect(canvas.getByRole('status')).toHaveTextContent('Copied');
	}}
>
	{#snippet template(args)}
		<Pre {...args}>
			<pre class="twinkleplop language-shellsession"><code
					><span class="l"
						><span class="tok prompt">$</span> <span class="tok function">systemctl</span
						> status app</span
					>
<span class="l"><span class="tok output">Active: failed (Result: exit-code)</span></span></code
				></pre>
		</Pre>
	{/snippet}
</Story>

<!-- A fence marked nocopy has no button at all, which is also what a reader without javascript
	 gets, since a button that cannot reach a clipboard is not offered. -->
<Story
	name="NoCopy"
	args={{ code: script, lang: 'bash', nocopy: true }}
	play={async ({ canvas }) => {
		await expect(canvas.queryByRole('button')).toBeNull();
	}}
>
	{#snippet template(args)}
		<Pre {...args}>
			<pre class="twinkleplop language-bash"><code
					><span class="l">ln -sfn /opt/app/current</span></code
				></pre>
		</Pre>
	{/snippet}
</Story>
