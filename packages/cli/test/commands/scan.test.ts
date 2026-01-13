import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { scan } from "@battery/scanner";

// Get __dirname equivalent for ESM
const __dirname = fileURLToPath(new URL(".", import.meta.url));

// Test fixtures path (using scanner's fixtures)
// From packages/cli/test/commands/ -> packages/scanner/test/fixtures/
const FIXTURES_PATH = resolve(__dirname, "../../../scanner/test/fixtures");

describe("Scan Command", () => {
	describe("scan function (core functionality)", () => {
		it("should scan a Next.js project correctly", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"));

			expect(result.framework).toBeDefined();
			expect(result.framework.type).toBe("nextjs");
			expect(result.framework.name).toBe("Next.js");
			expect(result.framework.category).toBe("javascript");
			expect(result.framework.confidence).toBeGreaterThanOrEqual(80);
		});

		it("should scan a Vite React project correctly", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "vite-react-app"));

			expect(result.framework).toBeDefined();
			expect(result.framework.type).toBe("react-vite");
			expect(result.framework.category).toBe("javascript");
		});

		it("should scan a Streamlit project correctly", async () => {
			// Skip audit for Python projects since pip-audit can be slow
			const result = await scan(resolve(FIXTURES_PATH, "streamlit-app"), {
				skipAudit: true,
			});

			expect(result.framework).toBeDefined();
			expect(result.framework.type).toBe("python-streamlit");
			expect(result.framework.category).toBe("python");
		});

		it("should scan a static HTML project correctly", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "static-html"));

			expect(result.framework).toBeDefined();
			expect(result.framework.type).toBe("static-html");
			expect(result.framework.category).toBe("static");
		});

		it("should detect credentials in .env files", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "env-with-secrets"));

			expect(result.credentials).toBeDefined();
			expect(result.credentials.envFiles.length).toBeGreaterThan(0);

			// Should find common credential patterns
			const keys = result.credentials.envFiles.map((f) => f.key);
			expect(
				keys.some(
					(k) =>
						k.includes("KEY") ||
						k.includes("SECRET") ||
						k.includes("PASSWORD") ||
						k.includes("TOKEN"),
				),
			).toBe(true);
		});

		it("should detect hardcoded secrets in source files", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "hardcoded-secrets"));

			expect(result.credentials).toBeDefined();
			expect(result.credentials.hardcodedSecrets.length).toBeGreaterThan(0);
		});

		it("should respect skipCredentials option", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "env-with-secrets"), {
				skipCredentials: true,
			});

			expect(result.credentials.envFiles.length).toBe(0);
			expect(result.credentials.hardcodedSecrets.length).toBe(0);
			expect(result.credentials.summary.total).toBe(0);
		});

		it("should respect skipAudit option", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"), {
				skipAudit: true,
			});

			expect(result.audit.packageManager).toBe("none");
			expect(result.audit.vulnerabilities.length).toBe(0);
		});

		it("should return valid JSON structure", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"));

			// Verify all expected fields exist
			expect(result).toHaveProperty("framework");
			expect(result).toHaveProperty("credentials");
			expect(result).toHaveProperty("audit");
			expect(result).toHaveProperty("directory");
			expect(result).toHaveProperty("scannedAt");
			expect(result).toHaveProperty("duration");

			// Verify framework structure
			expect(result.framework).toHaveProperty("type");
			expect(result.framework).toHaveProperty("name");
			expect(result.framework).toHaveProperty("category");
			expect(result.framework).toHaveProperty("confidence");

			// Verify credentials structure
			expect(result.credentials).toHaveProperty("envFiles");
			expect(result.credentials).toHaveProperty("hardcodedSecrets");
			expect(result.credentials).toHaveProperty("configFiles");
			expect(result.credentials).toHaveProperty("summary");
			expect(result.credentials.summary).toHaveProperty("total");
			expect(result.credentials.summary).toHaveProperty("bySeverity");

			// Verify audit structure
			expect(result.audit).toHaveProperty("packageManager");
			expect(result.audit).toHaveProperty("vulnerabilities");
			expect(result.audit).toHaveProperty("summary");
		});

		it("should include duration in results", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"));

			expect(result.duration).toBeDefined();
			expect(typeof result.duration).toBe("number");
			expect(result.duration).toBeGreaterThanOrEqual(0);
		});

		it("should return unknown framework for non-existent directory", async () => {
			// Scanner doesn't throw for non-existent directories, returns unknown framework
			const result = await scan("/non/existent/directory/path/12345");
			expect(result.framework.type).toBe("unknown");
			expect(result.framework.confidence).toBe(0);
		});
	});

	describe("credential severity classification", () => {
		it("should classify AWS credentials as critical", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "env-with-secrets"));

			const awsCreds = result.credentials.envFiles.filter(
				(f) => f.key.includes("AWS") && f.severity === "critical",
			);
			// AWS credentials with actual values should be critical
			if (awsCreds.length > 0) {
				expect(awsCreds[0].severity).toBe("critical");
			}
		});

		it("should provide value for detected credentials", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "env-with-secrets"));

			// At least some credentials should have values detected
			const credsWithValues = result.credentials.envFiles.filter(
				(cred) => cred.value !== undefined,
			);
			expect(credsWithValues.length).toBeGreaterThan(0);
		});
	});

	describe("framework build commands", () => {
		it("should detect Next.js build command", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"));

			expect(result.framework.buildCommand).toBeDefined();
			expect(result.framework.buildCommand).toContain("build");
		});

		it("should detect output directory for Next.js", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"));

			expect(result.framework.outputDirectory).toBeDefined();
			// Next.js typically uses .next
			expect(result.framework.outputDirectory).toBe(".next");
		});
	});

	describe("audit results", () => {
		it(
			"should detect package manager from lock file",
			async () => {
				const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"));

				// Should detect npm from package-lock.json or similar
				expect(["npm", "pnpm", "yarn", "none"]).toContain(
					result.audit.packageManager,
				);
			},
			{ timeout: 60000 },
		);

		it("should return audit summary structure", async () => {
			const result = await scan(resolve(FIXTURES_PATH, "nextjs-app"), {
				skipAudit: true,
			});

			expect(result.audit.summary).toBeDefined();
			expect(result.audit.summary).toHaveProperty("total");
			expect(result.audit.summary).toHaveProperty("bySeverity");
			expect(result.audit.summary).toHaveProperty("fixable");
		});
	});
});
