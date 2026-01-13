import { join } from "node:path";
import type {
	AuditResult,
	Vulnerability,
	VulnerabilitySeverity,
} from "@battery/shared";
import type { NpmAuditOutput, NpmVulnerabilityVia } from "../types.js";
import { exec } from "../utils/exec.js";
import { exists } from "../utils/fs.js";

export async function runNpmAudit(rootDir: string): Promise<AuditResult> {
	const hasPackageLock = await exists(join(rootDir, "package-lock.json"));
	const hasPnpmLock = await exists(join(rootDir, "pnpm-lock.yaml"));
	const hasYarnLock = await exists(join(rootDir, "yarn.lock"));

	if (!hasPackageLock && !hasPnpmLock && !hasYarnLock) {
		return createEmptyResult();
	}

	try {
		let command = "npm audit --json";
		if (hasPnpmLock) {
			command = "pnpm audit --json";
		} else if (hasYarnLock && !hasPackageLock) {
			command = "yarn audit --json";
		}

		const { stdout, stderr } = await exec(command, {
			cwd: rootDir,
			timeout: 120000,
		});

		const outputToParse = stdout || stderr;
		if (!outputToParse.trim()) {
			return createEmptyResult();
		}

		if (hasPnpmLock) {
			return parsePnpmAuditOutput(outputToParse);
		}

		if (hasYarnLock && !hasPackageLock) {
			return parseYarnAuditOutput(outputToParse);
		}

		return parseNpmAuditOutput(outputToParse);
	} catch (error) {
		return createEmptyResult();
	}
}

function parseNpmAuditOutput(output: string): AuditResult {
	try {
		const parsed: NpmAuditOutput = JSON.parse(output);
		const vulnerabilities = extractNpmVulnerabilities(parsed);
		const metadata = parsed.metadata?.vulnerabilities;

		return {
			packageManager: "npm",
			vulnerabilities,
			summary: {
				total: metadata?.total || vulnerabilities.length,
				bySeverity: {
					critical: metadata?.critical || 0,
					high: metadata?.high || 0,
					moderate: metadata?.moderate || 0,
					low: metadata?.low || 0,
					info: metadata?.info || 0,
				},
				fixable: vulnerabilities.filter((v) => v.fixedVersion).length,
			},
			raw: parsed,
		};
	} catch {
		return createEmptyResult();
	}
}

function extractNpmVulnerabilities(output: NpmAuditOutput): Vulnerability[] {
	const vulnerabilities: Vulnerability[] = [];

	if (!output.vulnerabilities) {
		return vulnerabilities;
	}

	for (const [name, vuln] of Object.entries(output.vulnerabilities)) {
		const viaDetails = vuln.via.filter(
			(v): v is NpmVulnerabilityVia => typeof v === "object",
		);

		if (viaDetails.length === 0) {
			vulnerabilities.push({
				id: `npm-${name}`,
				package: name,
				installedVersion: "unknown",
				vulnerableRange: vuln.range,
				fixedVersion: getFixedVersion(vuln.fixAvailable),
				severity: normalizeSeverity(vuln.severity),
				title: `Vulnerability in ${name}`,
			});
			continue;
		}

		for (const detail of viaDetails) {
			vulnerabilities.push({
				id: `npm-${detail.source}`,
				package: name,
				installedVersion: "unknown",
				vulnerableRange: detail.range,
				fixedVersion: getFixedVersion(vuln.fixAvailable),
				severity: normalizeSeverity(detail.severity),
				title: detail.title,
				url: detail.url,
			});
		}
	}

	return deduplicateVulnerabilities(vulnerabilities);
}

function parsePnpmAuditOutput(output: string): AuditResult {
	try {
		const parsed = JSON.parse(output);

		if (parsed.advisories) {
			const vulnerabilities: Vulnerability[] = [];

			for (const advisory of Object.values(parsed.advisories) as Array<{
				id: number;
				module_name: string;
				vulnerable_versions: string;
				patched_versions: string;
				severity: string;
				title: string;
				url: string;
			}>) {
				vulnerabilities.push({
					id: `pnpm-${advisory.id}`,
					package: advisory.module_name,
					installedVersion: "unknown",
					vulnerableRange: advisory.vulnerable_versions,
					fixedVersion:
						advisory.patched_versions !== "<0.0.0"
							? advisory.patched_versions
							: undefined,
					severity: normalizeSeverity(advisory.severity),
					title: advisory.title,
					url: advisory.url,
				});
			}

			return {
				packageManager: "npm",
				vulnerabilities,
				summary: buildSummary(vulnerabilities),
				raw: parsed,
			};
		}

		return parseNpmAuditOutput(output);
	} catch {
		return createEmptyResult();
	}
}

function parseYarnAuditOutput(output: string): AuditResult {
	const vulnerabilities: Vulnerability[] = [];

	const lines = output.trim().split("\n");
	for (const line of lines) {
		try {
			const entry = JSON.parse(line);
			if (entry.type === "auditAdvisory" && entry.data?.advisory) {
				const advisory = entry.data.advisory;
				vulnerabilities.push({
					id: `yarn-${advisory.id}`,
					package: advisory.module_name,
					installedVersion: "unknown",
					vulnerableRange: advisory.vulnerable_versions,
					fixedVersion: advisory.patched_versions,
					severity: normalizeSeverity(advisory.severity),
					title: advisory.title,
					url: advisory.url,
				});
			}
		} catch {}
	}

	return {
		packageManager: "npm",
		vulnerabilities,
		summary: buildSummary(vulnerabilities),
	};
}

function normalizeSeverity(severity: string): VulnerabilitySeverity {
	const normalized = severity?.toLowerCase();
	if (["critical", "high", "moderate", "low", "info"].includes(normalized)) {
		return normalized as VulnerabilitySeverity;
	}
	return "info";
}

function getFixedVersion(
	fixAvailable: boolean | { name: string; version: string },
): string | undefined {
	if (typeof fixAvailable === "object" && fixAvailable !== null) {
		return fixAvailable.version;
	}
	return undefined;
}

function buildSummary(
	vulnerabilities: Vulnerability[],
): AuditResult["summary"] {
	const bySeverity: Record<VulnerabilitySeverity, number> = {
		critical: 0,
		high: 0,
		moderate: 0,
		low: 0,
		info: 0,
	};

	for (const vuln of vulnerabilities) {
		bySeverity[vuln.severity]++;
	}

	return {
		total: vulnerabilities.length,
		bySeverity,
		fixable: vulnerabilities.filter((v) => v.fixedVersion).length,
	};
}

function deduplicateVulnerabilities(vulns: Vulnerability[]): Vulnerability[] {
	const seen = new Set<string>();
	return vulns.filter((v) => {
		const key = `${v.package}:${v.id}`;
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

function createEmptyResult(): AuditResult {
	return {
		packageManager: "npm",
		vulnerabilities: [],
		summary: {
			total: 0,
			bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
			fixable: 0,
		},
	};
}
