import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { detectFramework } from "../src/framework/index.js";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures");

describe("detectFramework", () => {
	it("detects Next.js projects", async () => {
		const result = await detectFramework(join(FIXTURES_DIR, "nextjs-app"));

		expect(result.type).toBe("nextjs");
		expect(result.category).toBe("javascript");
		expect(result.name).toBe("Next.js");
		expect(result.confidence).toBeGreaterThanOrEqual(80);
		expect(result.version).toBe("14.2.0");
		expect(result.buildCommand).toBe("npm run build");
		expect(result.outputDirectory).toBe(".next");
	});

	it("detects Vite + React projects", async () => {
		const result = await detectFramework(join(FIXTURES_DIR, "vite-react-app"));

		expect(result.type).toBe("react-vite");
		expect(result.category).toBe("javascript");
		expect(result.name).toBe("React (Vite)");
		expect(result.confidence).toBeGreaterThanOrEqual(80);
		expect(result.version).toBe("18.2.0");
		expect(result.buildCommand).toBe("npm run build");
		expect(result.outputDirectory).toBe("dist");
	});

	it("detects Streamlit projects", async () => {
		const result = await detectFramework(join(FIXTURES_DIR, "streamlit-app"));

		expect(result.type).toBe("python-streamlit");
		expect(result.category).toBe("python");
		expect(result.name).toBe("Streamlit");
		expect(result.confidence).toBeGreaterThanOrEqual(70);
		expect(result.version).toBe("1.30.0");
	});

	it("detects static HTML projects", async () => {
		const result = await detectFramework(join(FIXTURES_DIR, "static-html"));

		expect(result.type).toBe("static-html");
		expect(result.category).toBe("static");
		expect(result.name).toBe("Static HTML");
		expect(result.confidence).toBeGreaterThanOrEqual(50);
	});

	it("returns unknown for empty directories", async () => {
		const result = await detectFramework("/tmp/nonexistent-dir-12345");

		expect(result.type).toBe("unknown");
		expect(result.confidence).toBe(0);
	});
});
