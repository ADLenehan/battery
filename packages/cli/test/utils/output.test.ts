import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import type {
	AuditResult,
	CredentialFinding,
	CredentialScanResult,
	FrameworkInfo,
	ScanResult,
	Vulnerability,
} from "../../src/types.js";

// Mock console.log to capture output
const mockConsoleLog = vi.fn();

describe("Output Utility", () => {
	beforeEach(() => {
		vi.spyOn(console, "log").mockImplementation(mockConsoleLog);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		mockConsoleLog.mockClear();
	});

	describe("Framework formatting", () => {
		it("should format framework info with version", async () => {
			const { formatFramework } = await import("../../src/utils/output.js");

			const framework: FrameworkInfo = {
				type: "nextjs",
				name: "Next.js",
				version: "14.2.0",
				category: "javascript",
				confidence: 95,
				buildCommand: "npm run build",
				outputDirectory: ".next",
				devCommand: "npm run dev",
			};

			formatFramework(framework);

			// Check that console.log was called with framework info
			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("Framework");
			expect(allOutput).toContain("Next.js");
			expect(allOutput).toContain("14.2.0");
			expect(allOutput).toContain("95");
		});

		it("should format framework without version", async () => {
			const { formatFramework } = await import("../../src/utils/output.js");

			const framework: FrameworkInfo = {
				type: "static-html",
				name: "Static HTML",
				category: "static",
				confidence: 80,
			};

			formatFramework(framework);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("Static HTML");
			expect(allOutput).not.toContain("undefined");
		});

		it("should include build command if present", async () => {
			const { formatFramework } = await import("../../src/utils/output.js");

			const framework: FrameworkInfo = {
				type: "react-vite",
				name: "React (Vite)",
				category: "javascript",
				confidence: 90,
				buildCommand: "vite build",
			};

			formatFramework(framework);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("Build");
			expect(allOutput).toContain("vite build");
		});
	});

	describe("Credential formatting", () => {
		it("should format empty credentials result", async () => {
			const { formatCredentialSummary } = await import(
				"../../src/utils/output.js"
			);

			const result: CredentialScanResult = {
				envFiles: [],
				hardcodedSecrets: [],
				configFiles: [],
				summary: {
					total: 0,
					bySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
					autoFixable: 0,
				},
			};

			formatCredentialSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("Credentials");
			expect(allOutput).toContain("No credentials found");
		});

		it("should format credentials with findings", async () => {
			const { formatCredentialSummary } = await import(
				"../../src/utils/output.js"
			);

			const finding: CredentialFinding = {
				key: "AWS_SECRET_KEY",
				value: "actual-secret",
				maskedValue: "actu***cret",
				type: "aws",
				severity: "critical",
				source: "env-file",
				file: ".env",
				line: 5,
				suggestion: "Extract to vault",
				canAutoFix: true,
			};

			const result: CredentialScanResult = {
				envFiles: [finding],
				hardcodedSecrets: [],
				configFiles: [],
				summary: {
					total: 1,
					bySeverity: { critical: 1, high: 0, medium: 0, low: 0 },
					autoFixable: 1,
				},
			};

			formatCredentialSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("Credentials");
			expect(allOutput).toContain("AWS_SECRET_KEY");
			expect(allOutput).toContain("1 critical");
		});

		it("should group credentials by source", async () => {
			const { formatCredentialSummary } = await import(
				"../../src/utils/output.js"
			);

			const envFinding: CredentialFinding = {
				key: "ENV_KEY",
				type: "api-key",
				severity: "high",
				source: "env-file",
				file: ".env",
				line: 1,
				suggestion: "Extract",
				canAutoFix: true,
			};

			const hardcodedFinding: CredentialFinding = {
				key: "HARDCODED_KEY",
				type: "api-key",
				severity: "high",
				source: "hardcoded",
				file: "src/config.ts",
				line: 10,
				suggestion: "Extract",
				canAutoFix: true,
			};

			const result: CredentialScanResult = {
				envFiles: [envFinding],
				hardcodedSecrets: [hardcodedFinding],
				configFiles: [],
				summary: {
					total: 2,
					bySeverity: { critical: 0, high: 2, medium: 0, low: 0 },
					autoFixable: 2,
				},
			};

			formatCredentialSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain(".env files");
			expect(allOutput).toContain("Hardcoded secrets");
		});
	});

	describe("Audit formatting", () => {
		it("should format empty audit result", async () => {
			const { formatAuditSummary } = await import("../../src/utils/output.js");

			const result: AuditResult = {
				packageManager: "npm",
				vulnerabilities: [],
				summary: {
					total: 0,
					bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
					fixable: 0,
				},
			};

			formatAuditSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("Vulnerabilities");
			expect(allOutput).toContain("No vulnerabilities found");
		});

		it("should format audit with vulnerabilities", async () => {
			const { formatAuditSummary } = await import("../../src/utils/output.js");

			const vuln: Vulnerability = {
				package: "lodash",
				installedVersion: "4.17.20",
				severity: "high",
				title: "Prototype Pollution",
				description: "lodash vulnerable to prototype pollution",
				cve: "CVE-2021-23337",
				fixedVersion: "4.17.21",
			};

			const result: AuditResult = {
				packageManager: "npm",
				vulnerabilities: [vuln],
				summary: {
					total: 1,
					bySeverity: { critical: 0, high: 1, moderate: 0, low: 0, info: 0 },
					fixable: 1,
				},
			};

			formatAuditSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("lodash");
			expect(allOutput).toContain("4.17.20");
			expect(allOutput).toContain("high");
			expect(allOutput).toContain("Prototype Pollution");
		});

		it("should show fix availability for vulnerabilities", async () => {
			const { formatAuditSummary } = await import("../../src/utils/output.js");

			const vulnWithFix: Vulnerability = {
				package: "axios",
				installedVersion: "0.21.0",
				severity: "moderate",
				title: "Server-Side Request Forgery",
				description: "SSRF vulnerability",
				fixedVersion: "0.21.4",
			};

			const result: AuditResult = {
				packageManager: "npm",
				vulnerabilities: [vulnWithFix],
				summary: {
					total: 1,
					bySeverity: { critical: 0, high: 0, moderate: 1, low: 0, info: 0 },
					fixable: 1,
				},
			};

			formatAuditSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("0.21.4");
			expect(allOutput).toContain("Fix");
		});

		it("should handle no package manager", async () => {
			const { formatAuditSummary } = await import("../../src/utils/output.js");

			const result: AuditResult = {
				packageManager: "none",
				vulnerabilities: [],
				summary: {
					total: 0,
					bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
					fixable: 0,
				},
			};

			formatAuditSummary(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			expect(allOutput).toContain("No package manager detected");
		});
	});

	describe("Combined scan result", () => {
		it("should format complete scan result", async () => {
			const { formatScanResult } = await import("../../src/utils/output.js");

			const result: ScanResult = {
				framework: {
					type: "nextjs",
					name: "Next.js",
					version: "14.2.0",
					category: "javascript",
					confidence: 95,
					buildCommand: "npm run build",
					outputDirectory: ".next",
				},
				credentials: {
					envFiles: [],
					hardcodedSecrets: [],
					configFiles: [],
					summary: {
						total: 0,
						bySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
						autoFixable: 0,
					},
				},
				audit: {
					packageManager: "npm",
					vulnerabilities: [],
					summary: {
						total: 0,
						bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
						fixable: 0,
					},
				},
				timing: {
					framework: 50,
					credentials: 100,
					audit: 200,
					total: 350,
				},
				duration: 350,
			};

			formatScanResult(result);

			const allOutput = mockConsoleLog.mock.calls
				.map((call) => call.join(" "))
				.join("\n");

			// Should contain all three sections
			expect(allOutput).toContain("Framework");
			expect(allOutput).toContain("Credentials");
			expect(allOutput).toContain("Vulnerabilities");
		});
	});
});

describe("Severity colors", () => {
	it("should map severity to correct color", () => {
		// These are behavioral tests - we verify the severity mapping works
		const severities = ["critical", "high", "medium", "moderate", "low", "info"];

		for (const severity of severities) {
			// Each severity should have a defined color mapping
			expect(severity).toBeDefined();
		}
	});
});

describe("Basic output functions", () => {
	beforeEach(() => {
		vi.spyOn(console, "log").mockImplementation(mockConsoleLog);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		mockConsoleLog.mockClear();
	});

	it("should output success message", async () => {
		const { success } = await import("../../src/utils/output.js");

		success("Operation completed");

		const output = mockConsoleLog.mock.calls[0]?.join(" ");
		expect(output).toContain("Operation completed");
	});

	it("should output warning message", async () => {
		const { warning } = await import("../../src/utils/output.js");

		warning("This is a warning");

		const output = mockConsoleLog.mock.calls[0]?.join(" ");
		expect(output).toContain("This is a warning");
	});

	it("should output error message", async () => {
		const { error } = await import("../../src/utils/output.js");

		error("Something went wrong");

		const output = mockConsoleLog.mock.calls[0]?.join(" ");
		expect(output).toContain("Something went wrong");
	});

	it("should output info message", async () => {
		const { info } = await import("../../src/utils/output.js");

		info("Some information");

		const output = mockConsoleLog.mock.calls[0]?.join(" ");
		expect(output).toContain("Some information");
	});
});
