import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { auditDependencies } from "../src/audit/index.js";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures");

describe("auditDependencies", () => {
	it("returns empty result for projects without lock files", async () => {
		const result = await auditDependencies(join(FIXTURES_DIR, "static-html"));

		expect(result.packageManager).toBe("none");
		expect(result.vulnerabilities).toHaveLength(0);
		expect(result.summary.total).toBe(0);
	});

	it("returns pip for Python projects", async () => {
		// Note: We only check that it identifies as pip, not that it runs pip-audit
		// because that would require a virtual environment and takes too long
		const result = await auditDependencies(
			join(FIXTURES_DIR, "streamlit-app"),
			"python",
		);
		expect(result.packageManager).toBe("pip");
	}, 180000); // Long timeout as pip-audit may actually run

	it("returns proper summary structure", async () => {
		const result = await auditDependencies(join(FIXTURES_DIR, "nextjs-app"));

		expect(result.summary).toBeDefined();
		expect(typeof result.summary.total).toBe("number");
		expect(result.summary.bySeverity).toBeDefined();
		expect(typeof result.summary.bySeverity.critical).toBe("number");
		expect(typeof result.summary.bySeverity.high).toBe("number");
		expect(typeof result.summary.bySeverity.moderate).toBe("number");
		expect(typeof result.summary.bySeverity.low).toBe("number");
		expect(typeof result.summary.bySeverity.info).toBe("number");
		expect(typeof result.summary.fixable).toBe("number");
	});
});
