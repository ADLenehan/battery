// Re-export scanner types for convenience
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
	ScanResult,
	ScanOptions,
} from "@battery/shared";

// CLI-specific types

export interface BatteryConfig {
	auth?: {
		token: string;
		expiresAt?: string;
		user: {
			id: string;
			email: string;
			name: string;
		};
	};
	defaultOrg?: string;
}

export interface DeployCommandOptions {
	skipScan?: boolean;
	dryRun?: boolean;
	yes?: boolean;
}

export interface ScanCommandOptions {
	json?: boolean;
	skipAudit?: boolean;
	skipCredentials?: boolean;
}

// Custom error for not-yet-implemented features
export class NotImplementedError extends Error {
	constructor(feature: string) {
		super(`${feature} is not yet implemented`);
		this.name = "NotImplementedError";
	}
}
