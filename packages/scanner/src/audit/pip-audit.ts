import { join } from "node:path";
import type {
	AuditResult,
	Vulnerability,
	VulnerabilitySeverity,
} from "@battery/shared";
import type { PipAuditOutput } from "../types.js";
import { commandExists, exec } from "../utils/exec.js";
import { exists } from "../utils/fs.js";

export async function runPipAudit(rootDir: string): Promise<AuditResult> {
	const hasRequirements = await exists(join(rootDir, "requirements.txt"));
	const hasPyproject = await exists(join(rootDir, "pyproject.toml"));

	if (!hasRequirements && !hasPyproject) {
		return createEmptyResult();
	}

	const hasPipAudit = await commandExists("pip-audit");
	if (!hasPipAudit) {
		return createEmptyResult();
	}

	try {
		let command = "pip-audit -f json";

		if (hasRequirements) {
			command = "pip-audit -r requirements.txt -f json";
		}

		const { stdout, stderr } = await exec(command, {
			cwd: rootDir,
			timeout: 180000,
		});

		const outputToParse = stdout || stderr;
		if (!outputToParse.trim()) {
			return createEmptyResult();
		}

		return parsePipAuditOutput(outputToParse);
	} catch {
		return createEmptyResult();
	}
}

function parsePipAuditOutput(output: string): AuditResult {
	try {
		const parsed: PipAuditOutput[] = JSON.parse(output);
		const vulnerabilities = extractPipVulnerabilities(parsed);

		return {
			packageManager: "pip",
			vulnerabilities,
			summary: buildSummary(vulnerabilities),
			raw: parsed,
		};
	} catch {
		return createEmptyResult();
	}
}

function extractPipVulnerabilities(
	packages: PipAuditOutput[],
): Vulnerability[] {
	const vulnerabilities: Vulnerability[] = [];

	for (const pkg of packages) {
		if (!pkg.vulns || pkg.vulns.length === 0) {
			continue;
		}

		for (const vuln of pkg.vulns) {
			vulnerabilities.push({
				id: vuln.id,
				package: pkg.name,
				installedVersion: pkg.version,
				vulnerableRange: `<${vuln.fix_versions[0] || "unknown"}`,
				fixedVersion: vuln.fix_versions[0],
				severity: inferSeverityFromId(vuln.id),
				title: vuln.description?.split("\n")[0] || vuln.id,
				description: vuln.description,
				aliases: vuln.aliases,
			});
		}
	}

	return vulnerabilities;
}

function inferSeverityFromId(id: string): VulnerabilitySeverity {
	if (id.startsWith("CVE-")) {
		return "high";
	}
	if (id.startsWith("PYSEC-")) {
		return "high";
	}
	if (id.startsWith("GHSA-")) {
		return "high";
	}
	return "moderate";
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

function createEmptyResult(): AuditResult {
	return {
		packageManager: "pip",
		vulnerabilities: [],
		summary: {
			total: 0,
			bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
			fixable: 0,
		},
	};
}
