import type {
	CredentialSeverity,
	CredentialType,
	FrameworkType,
} from "@battery/shared";

// ============ Internal Framework Detection ============

export interface PackageJson {
	name?: string;
	version?: string;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	scripts?: Record<string, string>;
}

export interface PyProjectToml {
	project?: {
		name?: string;
		version?: string;
		dependencies?: string[];
	};
	tool?: {
		poetry?: {
			dependencies?: Record<string, string | { version: string }>;
		};
	};
}

export interface DetectionContext {
	rootDir: string;
	files: string[];
	packageJson?: PackageJson;
	requirementsTxt?: string;
	pyprojectToml?: PyProjectToml;
}

export interface DetectionResult {
	detected: boolean;
	confidence: number;
	version?: string;
	metadata?: Record<string, unknown>;
}

export interface FrameworkDetector {
	type: FrameworkType;
	detect: (context: DetectionContext) => Promise<DetectionResult>;
}

// ============ Internal Credential Scanning ============

export interface CredentialPattern {
	id: string;
	type: CredentialType;
	severity: CredentialSeverity;
	regex: RegExp;
	description: string;
	keywords?: string[];
	entropyThreshold?: number;
	allowlist?: RegExp[];
}

export interface PatternMatch {
	pattern: CredentialPattern;
	match: RegExpExecArray;
	line: number;
	column: number;
	entropy?: number;
}

// ============ Audit Parsing ============

export interface NpmAuditOutput {
	auditReportVersion?: number;
	vulnerabilities: Record<string, NpmVulnerability>;
	metadata: {
		vulnerabilities: {
			info: number;
			low: number;
			moderate: number;
			high: number;
			critical: number;
			total: number;
		};
	};
}

export interface NpmVulnerability {
	name: string;
	severity: string;
	isDirect: boolean;
	via: Array<string | NpmVulnerabilityVia>;
	effects: string[];
	range: string;
	nodes: string[];
	fixAvailable: boolean | { name: string; version: string };
}

export interface NpmVulnerabilityVia {
	source: number;
	name: string;
	dependency: string;
	title: string;
	url: string;
	severity: string;
	range: string;
}

export interface PipAuditOutput {
	name: string;
	version: string;
	vulns: PipVulnerability[];
}

export interface PipVulnerability {
	id: string;
	fix_versions: string[];
	aliases?: string[];
	description?: string;
}
