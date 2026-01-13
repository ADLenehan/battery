import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "jsdom",
		include: ["test/**/*.test.{ts,tsx}"],
		setupFiles: ["./test/setup.ts"],
		coverage: {
			reporter: ["text", "json", "html"],
			include: ["components/**/*.tsx", "lib/**/*.ts"],
		},
	},
	resolve: {
		alias: {
			"@": resolve(import.meta.dirname, "."),
		},
	},
});
