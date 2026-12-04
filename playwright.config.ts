import { defineConfig } from '@playwright/test';

export default defineConfig({
	webServer: {
		// bun is what the lockfile pins; npm here would resolve a tree nothing else uses
		command: 'bun run build && bun run preview',
		port: 4173,
		reuseExistingServer: !process.env.CI
	},
	testMatch: '**/*.e2e.{ts,js}'
});
