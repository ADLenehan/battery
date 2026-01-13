import { describe, it, expect } from "vitest";
import { join } from "node:path";
import {
	scanCredentials,
	CREDENTIAL_PATTERNS,
	calculateShannonEntropy,
} from "../src/credentials/index.js";

const FIXTURES_DIR = join(import.meta.dirname, "fixtures");

describe("scanCredentials", () => {
	it("detects secrets in .env files", async () => {
		const result = await scanCredentials(
			join(FIXTURES_DIR, "env-with-secrets"),
		);

		expect(result.envFiles.length).toBeGreaterThan(0);
		expect(result.summary.total).toBeGreaterThan(0);

		const hasAwsKey = result.envFiles.some(
			(f) => f.key === "AWS_ACCESS_KEY_ID" || f.type === "aws-access-key",
		);
		expect(hasAwsKey).toBe(true);

		const hasDatabaseUrl = result.envFiles.some(
			(f) => f.key === "DATABASE_URL" || f.type === "database-url",
		);
		expect(hasDatabaseUrl).toBe(true);
	});

	it("detects hardcoded secrets in source files", async () => {
		const result = await scanCredentials(
			join(FIXTURES_DIR, "hardcoded-secrets"),
		);

		expect(result.hardcodedSecrets.length).toBeGreaterThan(0);

		const hasCredential = result.hardcodedSecrets.some(
			(f) =>
				f.type === "aws-access-key" ||
				f.type === "api-key" ||
				f.type === "database-url",
		);
		expect(hasCredential).toBe(true);
	});

	it("does not flag environment variable references as secrets", async () => {
		const result = await scanCredentials(
			join(FIXTURES_DIR, "hardcoded-secrets"),
		);

		const cleanFile = result.hardcodedSecrets.filter((f) =>
			f.file.includes("clean.ts"),
		);
		expect(cleanFile.length).toBe(0);
	});

	it("provides masked values", async () => {
		const result = await scanCredentials(
			join(FIXTURES_DIR, "env-with-secrets"),
		);

		for (const finding of result.envFiles) {
			if (finding.value) {
				expect(finding.value).toContain("*");
			}
		}
	});

	it("categorizes findings by severity", async () => {
		const result = await scanCredentials(
			join(FIXTURES_DIR, "env-with-secrets"),
		);

		expect(result.summary.bySeverity).toBeDefined();
		expect(typeof result.summary.bySeverity.critical).toBe("number");
		expect(typeof result.summary.bySeverity.high).toBe("number");
		expect(typeof result.summary.bySeverity.medium).toBe("number");
		expect(typeof result.summary.bySeverity.low).toBe("number");
	});

	it("identifies auto-fixable credentials", async () => {
		const result = await scanCredentials(
			join(FIXTURES_DIR, "env-with-secrets"),
		);

		expect(result.summary.autoFixable).toBeGreaterThan(0);

		const autoFixable = result.envFiles.filter((f) => f.canAutoFix);
		expect(autoFixable.length).toBe(result.summary.autoFixable);
	});
});

describe("CREDENTIAL_PATTERNS", () => {
	it("matches AWS access keys", () => {
		const pattern = CREDENTIAL_PATTERNS.find((p) => p.id === "aws-access-key");
		expect(pattern).toBeDefined();

		const testKey = "AKIAIOSFODNN7EXAMPLE";
		pattern!.regex.lastIndex = 0;
		expect(pattern!.regex.test(testKey)).toBe(true);
	});

	it("matches GitHub tokens", () => {
		const pattern = CREDENTIAL_PATTERNS.find((p) => p.id === "github-token");
		expect(pattern).toBeDefined();

		const testToken = "ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx";
		pattern!.regex.lastIndex = 0;
		expect(pattern!.regex.test(testToken)).toBe(true);
	});

	it("matches Stripe secret keys", () => {
		const pattern = CREDENTIAL_PATTERNS.find(
			(p) => p.id === "stripe-secret-key",
		);
		expect(pattern).toBeDefined();

		const testKey = "sk_test_51H0abcdefghijklmnopqrstuvwxyz";
		pattern!.regex.lastIndex = 0;
		expect(pattern!.regex.test(testKey)).toBe(true);
	});

	it("matches database URLs", () => {
		const pattern = CREDENTIAL_PATTERNS.find((p) => p.id === "database-url");
		expect(pattern).toBeDefined();

		const testUrl = "postgres://user:password@localhost:5432/mydb";
		pattern!.regex.lastIndex = 0;
		expect(pattern!.regex.test(testUrl)).toBe(true);
	});
});

describe("calculateShannonEntropy", () => {
	it("returns 0 for empty strings", () => {
		expect(calculateShannonEntropy("")).toBe(0);
	});

	it("returns low entropy for repetitive strings", () => {
		expect(calculateShannonEntropy("aaaaaa")).toBeLessThan(1);
		expect(calculateShannonEntropy("abababab")).toBeLessThan(2);
	});

	it("returns high entropy for random-looking strings", () => {
		expect(calculateShannonEntropy("abc123XYZ!@#")).toBeGreaterThan(3);
		expect(
			calculateShannonEntropy("wJalrXUtnFEMI/K7MDENG/bPxRfiCY"),
		).toBeGreaterThan(4);
	});
});
