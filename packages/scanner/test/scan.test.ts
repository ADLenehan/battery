import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { scan } from "../src/index.js";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures");

describe("scan", () => {
	it("performs full scan of a Next.js project", async () => {
		const result = await scan(join(FIXTURES_DIR, "nextjs-app"));

		expect(result.directory).toContain("nextjs-app");
		expect(result.framework.type).toBe("nextjs");
		expect(result.credentials).toBeDefined();
		expect(result.audit).toBeDefined();
		expect(result.scannedAt).toBeInstanceOf(Date);
		expect(result.duration).toBeGreaterThanOrEqual(0);
	});

	it("respects skipFramework option", async () => {
		const result = await scan(join(FIXTURES_DIR, "nextjs-app"), {
			skipFramework: true,
		});

		expect(result.framework.type).toBe("unknown");
		expect(result.framework.confidence).toBe(0);
	});

	it("respects skipCredentials option", async () => {
		const result = await scan(join(FIXTURES_DIR, "env-with-secrets"), {
			skipCredentials: true,
		});

		expect(result.credentials.summary.total).toBe(0);
		expect(result.credentials.envFiles).toHaveLength(0);
	});

	it("respects skipAudit option", async () => {
		const result = await scan(join(FIXTURES_DIR, "nextjs-app"), {
			skipAudit: true,
		});

		expect(result.audit.packageManager).toBe("none");
		expect(result.audit.vulnerabilities).toHaveLength(0);
	});

	it("combines all scan results", async () => {
		const result = await scan(join(FIXTURES_DIR, "env-with-secrets"));

		expect(result.framework).toBeDefined();
		expect(result.credentials).toBeDefined();
		expect(result.audit).toBeDefined();
		expect(result.credentials.summary.total).toBeGreaterThan(0);
	});
});
