import { mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { scan } from "../src/index.js";

// Create temporary test directories for edge cases
const createTempDir = async () => {
	const dir = join(tmpdir(), `battery-scanner-test-${Date.now()}`);
	await mkdir(dir, { recursive: true });
	return dir;
};

describe("Framework Detection Edge Cases", () => {
	let tempDir: string;

	beforeEach(async () => {
		tempDir = await createTempDir();
	});

	afterEach(async () => {
		await rm(tempDir, { recursive: true, force: true });
	});

	describe("Empty and minimal projects", () => {
		it("should handle empty directory", async () => {
			const result = await scan(tempDir);

			expect(result.framework).toBeDefined();
			expect(result.framework.type).toBe("unknown");
			expect(result.framework.confidence).toBeLessThan(50);
		});

		it("should handle directory with only hidden files", async () => {
			await writeFile(join(tempDir, ".gitignore"), "node_modules");
			await writeFile(join(tempDir, ".env"), "SECRET=value");

			const result = await scan(tempDir);

			expect(result.framework).toBeDefined();
			// Should still detect credentials even with unknown framework
			expect(result.credentials.envFiles.length).toBeGreaterThan(0);
		});
	});

	describe("Malformed configuration files", () => {
		it("should handle invalid JSON in package.json", async () => {
			await writeFile(join(tempDir, "package.json"), "{ invalid json }");

			const result = await scan(tempDir);

			// Should not crash, should return unknown framework
			expect(result.framework).toBeDefined();
			expect(result.framework.type).toBe("unknown");
		});

		it("should handle empty package.json", async () => {
			await writeFile(join(tempDir, "package.json"), "{}");

			const result = await scan(tempDir);

			expect(result.framework).toBeDefined();
			// Empty package.json doesn't give us framework info
			expect(result.framework.type).toBe("unknown");
		});

		it("should handle package.json with no dependencies", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "test-project",
					version: "1.0.0",
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework).toBeDefined();
		});
	});

	describe("Next.js detection variants", () => {
		it("should detect Next.js from dependencies", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "nextjs-app",
					dependencies: {
						next: "14.2.0",
						react: "18.2.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("nextjs");
			expect(result.framework.version).toBe("14.2.0");
		});

		it("should detect Next.js with config file", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "nextjs-app",
					dependencies: { next: "14.0.0", react: "18.0.0" },
				}),
			);
			await writeFile(
				join(tempDir, "next.config.js"),
				"module.exports = {}",
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("nextjs");
			// Config file presence should boost confidence
			expect(result.framework.confidence).toBeGreaterThanOrEqual(80);
		});
	});

	describe("React detection variants", () => {
		it("should detect React with Vite", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "vite-react",
					dependencies: {
						react: "18.2.0",
					},
					devDependencies: {
						vite: "5.0.0",
					},
				}),
			);
			await writeFile(join(tempDir, "vite.config.ts"), "export default {}");

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("react-vite");
		});

		it("should detect React with Create React App", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "cra-app",
					dependencies: {
						react: "18.2.0",
						"react-scripts": "5.0.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("react-cra");
		});
	});

	describe("Static HTML detection", () => {
		it("should detect static HTML from index.html", async () => {
			await writeFile(
				join(tempDir, "index.html"),
				"<!DOCTYPE html><html><body>Hello</body></html>",
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("static-html");
			expect(result.framework.category).toBe("static");
		});

		it("should detect static HTML with CSS", async () => {
			await writeFile(
				join(tempDir, "index.html"),
				'<!DOCTYPE html><html><head><link rel="stylesheet" href="style.css"></head></html>',
			);
			await writeFile(join(tempDir, "style.css"), "body { color: red; }");

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("static-html");
		});
	});

	describe("Vue and Svelte detection", () => {
		it("should detect Vue from package.json", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "vue-app",
					dependencies: {
						vue: "3.4.0",
					},
					devDependencies: {
						vite: "5.0.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("vue");
		});

		it("should detect Svelte from package.json", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "svelte-app",
					dependencies: {
						svelte: "4.2.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("svelte");
		});

		it("should detect SvelteKit from package.json", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "sveltekit-app",
					devDependencies: {
						"@sveltejs/kit": "2.0.0",
						svelte: "4.2.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("sveltekit");
		});
	});

	describe("Framework priority", () => {
		it("should prioritize SvelteKit over Svelte", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "sveltekit-app",
					dependencies: {
						svelte: "4.2.0",
					},
					devDependencies: {
						"@sveltejs/kit": "2.0.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("sveltekit");
		});

		it("should prioritize Next.js over plain React", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "nextjs-app",
					dependencies: {
						next: "14.0.0",
						react: "18.2.0",
					},
					devDependencies: {
						vite: "5.0.0",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("nextjs");
		});
	});

	describe("Build command detection", () => {
		it("should detect build command from scripts", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "nextjs-app",
					dependencies: { next: "14.0.0", react: "18.0.0" },
					scripts: {
						build: "next build",
						dev: "next dev",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.buildCommand).toBe("npm run build");
		});

		it("should detect dev command from scripts", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					name: "nextjs-app",
					dependencies: { next: "14.0.0", react: "18.0.0" },
					scripts: {
						dev: "next dev",
					},
				}),
			);

			const result = await scan(tempDir);

			expect(result.framework.devCommand).toBe("npm run dev");
		});
	});

	describe("Confidence scoring", () => {
		it("should have reasonable confidence for Next.js with config file", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					dependencies: { next: "14.0.0", react: "18.0.0" },
				}),
			);
			await writeFile(join(tempDir, "next.config.js"), "module.exports = {}");

			const result = await scan(tempDir);

			expect(result.framework.confidence).toBeGreaterThanOrEqual(70);
		});

		it("should have lower confidence without config file", async () => {
			await writeFile(
				join(tempDir, "package.json"),
				JSON.stringify({
					dependencies: { react: "18.0.0" },
				}),
			);

			const result = await scan(tempDir);

			// Just React without Vite or CRA markers = lower confidence
			expect(result.framework.confidence).toBeLessThan(90);
		});

		it("should have very low confidence for unknown framework", async () => {
			await writeFile(join(tempDir, "random.txt"), "just some text");

			const result = await scan(tempDir);

			expect(result.framework.type).toBe("unknown");
			expect(result.framework.confidence).toBeLessThan(50);
		});
	});
});

describe("Scan result structure", () => {
	let tempDir: string;

	beforeEach(async () => {
		tempDir = await createTempDir();
	});

	afterEach(async () => {
		await rm(tempDir, { recursive: true, force: true });
	});

	it("should include duration information", async () => {
		await writeFile(
			join(tempDir, "package.json"),
			JSON.stringify({ dependencies: { next: "14.0.0" } }),
		);

		const result = await scan(tempDir);

		expect(result.duration).toBeDefined();
		expect(typeof result.duration).toBe("number");
		expect(result.duration).toBeGreaterThanOrEqual(0); // Can be 0 on fast machines
	});

	it("should include all expected fields", async () => {
		await writeFile(
			join(tempDir, "package.json"),
			JSON.stringify({ dependencies: { next: "14.0.0" } }),
		);

		const result = await scan(tempDir);

		expect(result.framework).toBeDefined();
		expect(result.credentials).toBeDefined();
		expect(result.audit).toBeDefined();
		expect(result.credentials.summary).toBeDefined();
		expect(result.audit.summary).toBeDefined();
	});
});
