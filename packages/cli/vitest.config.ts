import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		include: ["test/**/*.test.ts"],
		testTimeout: 30000, // 30s for API calls
		hookTimeout: 60000, // 60s for setup/teardown
		setupFiles: ["./test/setup.ts"],
		sequence: {
			// Run integration tests sequentially to avoid rate limits
			shuffle: false,
		},
		coverage: {
			reporter: ["text", "json", "html"],
			include: ["src/**/*.ts"],
		},
	},
});
