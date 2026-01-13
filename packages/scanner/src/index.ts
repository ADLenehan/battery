import type {
	AuditResult,
	CredentialScanResult,
	CredentialSeverity,
	FrameworkInfo,
	ScanOptions,
	ScanResult,
} from "@battery/shared";

export { detectFramework } from "./framework/index.js";
export {
	scanCredentials,
	CREDENTIAL_PATTERNS,
	calculateShannonEntropy,
} from "./credentials/index.js";
export { auditDependencies } from "./audit/index.js";

export type {
	FrameworkInfo,
	FrameworkType,
	FrameworkCategory,
	CredentialScanResult,
	CredentialFinding,
	CredentialSeverity,
	CredentialType,
	CredentialSource,
	AuditResult,
	Vulnerability,
	VulnerabilitySeverity,
	ScanOptions,
	ScanResult,
} from "@battery/shared";

import { auditDependencies } from "./audit/index.js";
import { scanCredentials } from "./credentials/index.js";
import { detectFramework } from "./framework/index.js";

export async function scan(
	rootDir: string,
	options: ScanOptions = {},
): Promise<ScanResult> {
	const startTime = Date.now();

	const framework = options.skipFramework
		? createUnknownFramework()
		: await detectFramework(rootDir);

	const credentials = options.skipCredentials
		? createEmptyCredentials()
		: await scanCredentials(rootDir, options);

	const audit = options.skipAudit
		? createEmptyAudit()
		: await auditDependencies(rootDir, framework.category);

	return {
		directory: rootDir,
		framework,
		credentials,
		audit,
		scannedAt: new Date(),
		duration: Date.now() - startTime,
	};
}

function createUnknownFramework(): FrameworkInfo {
	return {
		type: "unknown",
		category: "static",
		name: "Unknown",
		confidence: 0,
	};
}

function createEmptyCredentials(): CredentialScanResult {
	return {
		envFiles: [],
		hardcodedSecrets: [],
		configFiles: [],
		summary: {
			total: 0,
			bySeverity: { critical: 0, high: 0, medium: 0, low: 0 } as Record<
				CredentialSeverity,
				number
			>,
			autoFixable: 0,
			manualFixRequired: 0,
		},
	};
}

function createEmptyAudit(): AuditResult {
	return {
		packageManager: "none",
		vulnerabilities: [],
		summary: {
			total: 0,
			bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
			fixable: 0,
		},
	};
}
