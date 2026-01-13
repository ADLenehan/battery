import chalk from "chalk";
import type {
	AuditResult,
	CredentialFinding,
	CredentialScanResult,
	CredentialSeverity,
	FrameworkInfo,
	ScanResult,
	Vulnerability,
	VulnerabilitySeverity,
} from "../types.js";

// Basic output functions
export function success(message: string): void {
	console.log(chalk.green("✓"), message);
}

export function warning(message: string): void {
	console.log(chalk.yellow("!"), message);
}

export function error(message: string): void {
	console.log(chalk.red("✗"), message);
}

export function info(message: string): void {
	console.log(chalk.blue("i"), message);
}

// Severity colors
function severityColor(
	severity: CredentialSeverity | VulnerabilitySeverity,
): typeof chalk {
	switch (severity) {
		case "critical":
			return chalk.red.bold;
		case "high":
			return chalk.red;
		case "medium":
		case "moderate":
			return chalk.yellow;
		case "low":
			return chalk.dim;
		case "info":
			return chalk.dim;
		default:
			return chalk;
	}
}

// Framework formatting
export function formatFramework(framework: FrameworkInfo): void {
	console.log();
	console.log(chalk.bold("Framework"));
	console.log(
		`  └── ${chalk.cyan(framework.name)}${framework.version ? ` ${framework.version}` : ""} ${chalk.dim(`(${framework.confidence}% confidence)`)}`,
	);

	if (framework.buildCommand) {
		console.log(`      Build: ${chalk.dim(framework.buildCommand)}`);
	}
	if (framework.outputDirectory) {
		console.log(`      Output: ${chalk.dim(framework.outputDirectory)}`);
	}
}

// Credential formatting
export function formatCredentialFinding(
	finding: CredentialFinding,
	prefix = "  ",
): string {
	const sev = severityColor(finding.severity);
	const location = `${finding.file}:${finding.line}`;
	return `${prefix}${sev(finding.severity.padEnd(8))} ${chalk.bold(finding.key)} ${chalk.dim(`in ${location}`)}`;
}

export function formatCredentialSummary(result: CredentialScanResult): void {
	const { summary } = result;

	console.log();
	console.log(chalk.bold("Credentials"));

	if (summary.total === 0) {
		console.log("  └──", chalk.green("No credentials found"));
		return;
	}

	// Group by source
	const sources: { label: string; findings: CredentialFinding[] }[] = [];

	if (result.envFiles.length > 0) {
		sources.push({ label: ".env files", findings: result.envFiles });
	}
	if (result.hardcodedSecrets.length > 0) {
		sources.push({
			label: "Hardcoded secrets",
			findings: result.hardcodedSecrets,
		});
	}
	if (result.configFiles.length > 0) {
		sources.push({ label: "Config files", findings: result.configFiles });
	}

	for (let i = 0; i < sources.length; i++) {
		const source = sources[i];
		const isLast = i === sources.length - 1;
		const prefix = isLast ? "  └──" : "  ├──";
		const childPrefix = isLast ? "      " : "  │   ";

		console.log(`${prefix} ${source.label} (${source.findings.length})`);

		for (let j = 0; j < source.findings.length; j++) {
			const finding = source.findings[j];
			const findingIsLast = j === source.findings.length - 1;
			const findingPrefix = findingIsLast
				? `${childPrefix}└── `
				: `${childPrefix}├── `;
			const sev = severityColor(finding.severity);
			console.log(
				`${findingPrefix}${chalk.bold(finding.key)} ${sev(`(${finding.severity})`)} ${chalk.dim(`- line ${finding.line}`)}`,
			);
		}
	}

	// Summary line
	console.log();
	const parts: string[] = [];
	if (summary.bySeverity.critical > 0)
		parts.push(chalk.red.bold(`${summary.bySeverity.critical} critical`));
	if (summary.bySeverity.high > 0)
		parts.push(chalk.red(`${summary.bySeverity.high} high`));
	if (summary.bySeverity.medium > 0)
		parts.push(chalk.yellow(`${summary.bySeverity.medium} medium`));
	if (summary.bySeverity.low > 0)
		parts.push(chalk.dim(`${summary.bySeverity.low} low`));

	console.log(
		`  ${chalk.bold(summary.total)} credentials found: ${parts.join(", ")}`,
	);
	if (summary.autoFixable > 0) {
		console.log(
			`  ${chalk.green(summary.autoFixable)} can be auto-extracted to vault`,
		);
	}
}

// Vulnerability formatting
export function formatVulnerability(
	vuln: Vulnerability,
	prefix = "  ",
): string {
	const sev = severityColor(vuln.severity);
	const fix = vuln.fixedVersion
		? chalk.green(`→ ${vuln.fixedVersion}`)
		: chalk.dim("no fix");
	return `${prefix}${sev(vuln.severity.padEnd(8))} ${chalk.bold(vuln.package)}@${vuln.installedVersion} ${fix}`;
}

export function formatAuditSummary(result: AuditResult): void {
	console.log();
	console.log(chalk.bold("Vulnerabilities"));

	if (result.packageManager === "none") {
		console.log("  └──", chalk.dim("No package manager detected"));
		return;
	}

	if (result.summary.total === 0) {
		console.log("  └──", chalk.green("No vulnerabilities found"));
		return;
	}

	// List vulnerabilities
	for (let i = 0; i < result.vulnerabilities.length; i++) {
		const vuln = result.vulnerabilities[i];
		const isLast = i === result.vulnerabilities.length - 1;
		const prefix = isLast ? "  └── " : "  ├── ";
		const sev = severityColor(vuln.severity);

		console.log(
			`${prefix}${chalk.bold(vuln.package)}@${vuln.installedVersion} ${sev(`(${vuln.severity})`)}`,
		);

		const detailPrefix = isLast ? "      " : "  │   ";
		console.log(`${detailPrefix}${vuln.title}`);

		if (vuln.fixedVersion) {
			console.log(
				`${detailPrefix}${chalk.green(`Fix: upgrade to ${vuln.fixedVersion}`)}`,
			);
		}
	}

	// Summary line
	console.log();
	const parts: string[] = [];
	if (result.summary.bySeverity.critical > 0)
		parts.push(
			chalk.red.bold(`${result.summary.bySeverity.critical} critical`),
		);
	if (result.summary.bySeverity.high > 0)
		parts.push(chalk.red(`${result.summary.bySeverity.high} high`));
	if (result.summary.bySeverity.moderate > 0)
		parts.push(chalk.yellow(`${result.summary.bySeverity.moderate} moderate`));
	if (result.summary.bySeverity.low > 0)
		parts.push(chalk.dim(`${result.summary.bySeverity.low} low`));

	console.log(
		`  ${chalk.bold(result.summary.total)} vulnerabilities found: ${parts.join(", ")}`,
	);
	if (result.summary.fixable > 0) {
		console.log(
			`  ${chalk.green(result.summary.fixable)} fixable with upgrades`,
		);
	}
}

// Combined scan result formatting
export function formatScanResult(result: ScanResult): void {
	formatFramework(result.framework);
	formatCredentialSummary(result.credentials);
	formatAuditSummary(result.audit);
}
