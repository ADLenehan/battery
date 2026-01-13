import { describe, expect, it } from "vitest";
import type {
	AuditResult,
	CredentialFinding,
	CredentialScanResult,
	CredentialSeverity,
	CredentialSource,
	CredentialType,
	FrameworkCategory,
	FrameworkInfo,
	FrameworkType,
	ScanOptions,
	ScanResult,
	Vulnerability,
	VulnerabilitySeverity,
} from "../src/index.js";

describe("Type definitions", () => {
	describe("FrameworkType", () => {
		it("should allow valid framework types", () => {
			const types: FrameworkType[] = [
				"nextjs",
				"react-vite",
				"react-cra",
				"vue",
				"svelte",
				"sveltekit",
				"python-streamlit",
				"python-flask",
				"python-fastapi",
				"static-html",
				"unknown",
			];
			expect(types).toHaveLength(11);
		});
	});

	describe("FrameworkCategory", () => {
		it("should allow valid categories", () => {
			const categories: FrameworkCategory[] = ["javascript", "python", "static"];
			expect(categories).toHaveLength(3);
		});
	});

	describe("FrameworkInfo", () => {
		it("should structure framework info correctly", () => {
			const info: FrameworkInfo = {
				type: "nextjs",
				category: "javascript",
				name: "Next.js",
				version: "14.0.0",
				buildCommand: "next build",
				outputDirectory: ".next",
				devCommand: "next dev",
				confidence: 1.0,
			};

			expect(info.type).toBe("nextjs");
			expect(info.category).toBe("javascript");
			expect(info.confidence).toBe(1.0);
		});

		it("should allow optional fields to be undefined", () => {
			const info: FrameworkInfo = {
				type: "unknown",
				category: "static",
				name: "Unknown",
				confidence: 0,
			};

			expect(info.version).toBeUndefined();
			expect(info.buildCommand).toBeUndefined();
		});
	});

	describe("CredentialSeverity", () => {
		it("should allow valid severity levels", () => {
			const severities: CredentialSeverity[] = ["critical", "high", "medium", "low"];
			expect(severities).toHaveLength(4);
		});
	});

	describe("CredentialType", () => {
		it("should allow valid credential types", () => {
			const types: CredentialType[] = [
				"aws-access-key",
				"aws-secret-key",
				"api-key",
				"password",
				"private-key",
				"oauth-token",
				"jwt",
				"database-url",
				"connection-string",
				"generic-secret",
			];
			expect(types).toHaveLength(10);
		});
	});

	describe("CredentialSource", () => {
		it("should allow valid sources", () => {
			const sources: CredentialSource[] = ["env-file", "hardcoded", "config-file"];
			expect(sources).toHaveLength(3);
		});
	});

	describe("CredentialFinding", () => {
		it("should structure credential finding correctly", () => {
			const finding: CredentialFinding = {
				type: "api-key",
				source: "hardcoded",
				severity: "high",
				file: "src/config.ts",
				line: 10,
				column: 5,
				key: "API_KEY",
				value: "sk_test_xxx",
				pattern: "api-key-pattern",
				suggestion: "Use environment variables",
				canAutoFix: true,
			};

			expect(finding.type).toBe("api-key");
			expect(finding.line).toBe(10);
			expect(finding.canAutoFix).toBe(true);
		});

		it("should allow optional value field", () => {
			const finding: CredentialFinding = {
				type: "password",
				source: "env-file",
				severity: "medium",
				file: ".env",
				line: 5,
				key: "DB_PASSWORD",
				pattern: "password-pattern",
				suggestion: "Use secrets manager",
				canAutoFix: false,
			};

			expect(finding.value).toBeUndefined();
			expect(finding.column).toBeUndefined();
		});
	});

	describe("CredentialScanResult", () => {
		it("should structure scan result correctly", () => {
			const result: CredentialScanResult = {
				envFiles: [],
				hardcodedSecrets: [],
				configFiles: [],
				summary: {
					total: 0,
					bySeverity: {
						critical: 0,
						high: 0,
						medium: 0,
						low: 0,
					},
					autoFixable: 0,
					manualFixRequired: 0,
				},
			};

			expect(result.summary.total).toBe(0);
			expect(result.summary.bySeverity.critical).toBe(0);
		});
	});

	describe("VulnerabilitySeverity", () => {
		it("should allow valid severity levels", () => {
			const severities: VulnerabilitySeverity[] = [
				"critical",
				"high",
				"moderate",
				"low",
				"info",
			];
			expect(severities).toHaveLength(5);
		});
	});

	describe("Vulnerability", () => {
		it("should structure vulnerability correctly", () => {
			const vuln: Vulnerability = {
				id: "GHSA-1234",
				package: "lodash",
				installedVersion: "4.17.20",
				vulnerableRange: "<4.17.21",
				fixedVersion: "4.17.21",
				severity: "high",
				title: "Prototype Pollution",
				description: "A vulnerability description",
				url: "https://github.com/advisories/GHSA-1234",
				aliases: ["CVE-2021-23337"],
			};

			expect(vuln.id).toBe("GHSA-1234");
			expect(vuln.severity).toBe("high");
		});

		it("should allow optional fields", () => {
			const vuln: Vulnerability = {
				id: "VULN-001",
				package: "some-package",
				installedVersion: "1.0.0",
				vulnerableRange: "<=1.0.0",
				severity: "low",
				title: "Minor issue",
			};

			expect(vuln.fixedVersion).toBeUndefined();
			expect(vuln.description).toBeUndefined();
		});
	});

	describe("AuditResult", () => {
		it("should structure audit result correctly", () => {
			const result: AuditResult = {
				packageManager: "npm",
				vulnerabilities: [],
				summary: {
					total: 0,
					bySeverity: {
						critical: 0,
						high: 0,
						moderate: 0,
						low: 0,
						info: 0,
					},
					fixable: 0,
				},
			};

			expect(result.packageManager).toBe("npm");
			expect(result.summary.total).toBe(0);
		});

		it("should allow pip package manager", () => {
			const result: AuditResult = {
				packageManager: "pip",
				vulnerabilities: [],
				summary: {
					total: 0,
					bySeverity: {
						critical: 0,
						high: 0,
						moderate: 0,
						low: 0,
						info: 0,
					},
					fixable: 0,
				},
			};

			expect(result.packageManager).toBe("pip");
		});
	});

	describe("ScanResult", () => {
		it("should structure complete scan result", () => {
			const result: ScanResult = {
				directory: "/path/to/project",
				framework: {
					type: "nextjs",
					category: "javascript",
					name: "Next.js",
					confidence: 1.0,
				},
				credentials: {
					envFiles: [],
					hardcodedSecrets: [],
					configFiles: [],
					summary: {
						total: 0,
						bySeverity: { critical: 0, high: 0, medium: 0, low: 0 },
						autoFixable: 0,
						manualFixRequired: 0,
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
				scannedAt: new Date(),
				duration: 100,
			};

			expect(result.directory).toBe("/path/to/project");
			expect(result.framework.type).toBe("nextjs");
		});
	});

	describe("ScanOptions", () => {
		it("should allow all options to be optional", () => {
			const options: ScanOptions = {};
			expect(options.skipAudit).toBeUndefined();
		});

		it("should structure options correctly", () => {
			const options: ScanOptions = {
				skipAudit: true,
				skipCredentials: false,
				skipFramework: false,
				excludePatterns: ["node_modules", "dist"],
				maxFileSize: 1024 * 1024,
			};

			expect(options.skipAudit).toBe(true);
			expect(options.excludePatterns).toHaveLength(2);
			expect(options.maxFileSize).toBe(1048576);
		});
	});
});
