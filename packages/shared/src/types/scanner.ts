// ============ Framework Types ============

export type FrameworkType =
	| "nextjs"
	| "react-vite"
	| "react-cra"
	| "vue"
	| "svelte"
	| "sveltekit"
	| "python-streamlit"
	| "python-flask"
	| "python-fastapi"
	| "static-html"
	| "unknown";

export type FrameworkCategory = "javascript" | "python" | "static";

export interface FrameworkInfo {
	type: FrameworkType;
	category: FrameworkCategory;
	name: string;
	version?: string;
	buildCommand?: string;
	outputDirectory?: string;
	devCommand?: string;
	confidence: number;
}

// ============ Credential Types ============

export type CredentialSeverity = "critical" | "high" | "medium" | "low";

export type CredentialType =
	| "aws-access-key"
	| "aws-secret-key"
	| "api-key"
	| "password"
	| "private-key"
	| "oauth-token"
	| "jwt"
	| "database-url"
	| "connection-string"
	| "generic-secret";

export type CredentialSource = "env-file" | "hardcoded" | "config-file";

export interface CredentialFinding {
	type: CredentialType;
	source: CredentialSource;
	severity: CredentialSeverity;
	file: string;
	line: number;
	column?: number;
	key: string;
	value?: string;
	pattern: string;
	suggestion: string;
	canAutoFix: boolean;
}

export interface CredentialScanResult {
	envFiles: CredentialFinding[];
	hardcodedSecrets: CredentialFinding[];
	configFiles: CredentialFinding[];
	summary: {
		total: number;
		bySeverity: Record<CredentialSeverity, number>;
		autoFixable: number;
		manualFixRequired: number;
	};
}

// ============ Audit Types ============

export type VulnerabilitySeverity =
	| "critical"
	| "high"
	| "moderate"
	| "low"
	| "info";

export interface Vulnerability {
	id: string;
	package: string;
	installedVersion: string;
	vulnerableRange: string;
	fixedVersion?: string;
	severity: VulnerabilitySeverity;
	title: string;
	description?: string;
	url?: string;
	aliases?: string[];
}

export interface AuditResult {
	packageManager: "npm" | "pip" | "none";
	vulnerabilities: Vulnerability[];
	summary: {
		total: number;
		bySeverity: Record<VulnerabilitySeverity, number>;
		fixable: number;
	};
	raw?: unknown;
}

// ============ Combined Scan Types ============

export interface ScanResult {
	directory: string;
	framework: FrameworkInfo;
	credentials: CredentialScanResult;
	audit: AuditResult;
	scannedAt: Date;
	duration: number;
}

export interface ScanOptions {
	skipAudit?: boolean;
	skipCredentials?: boolean;
	skipFramework?: boolean;
	excludePatterns?: string[];
	maxFileSize?: number;
}
