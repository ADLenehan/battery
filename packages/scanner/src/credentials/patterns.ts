import type { CredentialPattern } from "../types.js";

export const CREDENTIAL_PATTERNS: CredentialPattern[] = [
	// ============ AWS ============
	{
		id: "aws-access-key",
		type: "aws-access-key",
		severity: "critical",
		regex:
			/\b(A3T[A-Z0-9]|AKIA|ABIA|ACCA|AGPA|AIDA|AIPA|ANPA|ANVA|APKA|AROA|ASCA|ASIA)[A-Z0-9]{16}\b/g,
		description: "AWS Access Key ID",
		keywords: ["AKIA", "ASIA", "ABIA", "ACCA", "aws"],
	},
	{
		id: "aws-secret-key",
		type: "aws-secret-key",
		severity: "critical",
		regex:
			/(?:aws_secret_access_key|aws_secret_key|secret_access_key)[\s]*[=:]["']?\s*([A-Za-z0-9/+=]{40})\b/gi,
		description: "AWS Secret Access Key",
		keywords: ["aws_secret", "secret_access_key"],
	},

	// ============ GitHub ============
	{
		id: "github-token",
		type: "oauth-token",
		severity: "critical",
		regex:
			/\b(ghp_[a-zA-Z0-9]{36}|gho_[a-zA-Z0-9]{36}|ghu_[a-zA-Z0-9]{36}|ghs_[a-zA-Z0-9]{36}|ghr_[a-zA-Z0-9]{36})\b/g,
		description: "GitHub Personal Access Token",
		keywords: ["ghp_", "gho_", "ghu_", "ghs_", "ghr_"],
	},
	{
		id: "github-fine-grained-token",
		type: "oauth-token",
		severity: "critical",
		regex: /\b(github_pat_[a-zA-Z0-9]{22}_[a-zA-Z0-9]{59})\b/g,
		description: "GitHub Fine-Grained Personal Access Token",
		keywords: ["github_pat_"],
	},

	// ============ Stripe ============
	{
		id: "stripe-secret-key",
		type: "api-key",
		severity: "critical",
		regex: /\b(sk_live_[a-zA-Z0-9]{24,}|sk_test_[a-zA-Z0-9]{24,})\b/g,
		description: "Stripe Secret Key",
		keywords: ["sk_live_", "sk_test_"],
	},
	{
		id: "stripe-restricted-key",
		type: "api-key",
		severity: "critical",
		regex: /\b(rk_live_[a-zA-Z0-9]{24,}|rk_test_[a-zA-Z0-9]{24,})\b/g,
		description: "Stripe Restricted Key",
		keywords: ["rk_live_", "rk_test_"],
	},

	// ============ Database URLs ============
	{
		id: "database-url",
		type: "database-url",
		severity: "critical",
		regex:
			/(?:postgres|postgresql|mysql|mongodb|mongodb\+srv|redis|rediss):\/\/[^:\s]+:[^@\s]+@[^\s"']+/gi,
		description: "Database Connection URL with credentials",
		keywords: [
			"postgres://",
			"postgresql://",
			"mysql://",
			"mongodb://",
			"redis://",
		],
	},

	// ============ Private Keys ============
	{
		id: "private-key",
		type: "private-key",
		severity: "critical",
		regex:
			/-----BEGIN\s+(?:RSA|DSA|EC|OPENSSH|PGP|ENCRYPTED)?\s*PRIVATE\s+KEY-----/g,
		description: "Private Key",
		keywords: ["BEGIN", "PRIVATE KEY"],
	},

	// ============ JWT ============
	{
		id: "jwt-token",
		type: "jwt",
		severity: "high",
		regex: /\beyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]+\b/g,
		description: "JSON Web Token",
		keywords: ["eyJ"],
		entropyThreshold: 4.0,
	},

	// ============ Slack ============
	{
		id: "slack-token",
		type: "oauth-token",
		severity: "critical",
		regex: /\bxox[baprs]-[0-9]{10,13}-[0-9]{10,13}[a-zA-Z0-9-]*\b/g,
		description: "Slack Token",
		keywords: ["xoxb-", "xoxa-", "xoxp-", "xoxr-", "xoxs-"],
	},
	{
		id: "slack-webhook",
		type: "api-key",
		severity: "high",
		regex:
			/https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[a-zA-Z0-9]+/g,
		description: "Slack Webhook URL",
		keywords: ["hooks.slack.com"],
	},

	// ============ Google ============
	{
		id: "google-api-key",
		type: "api-key",
		severity: "high",
		regex: /\bAIza[0-9A-Za-z_-]{35}\b/g,
		description: "Google API Key",
		keywords: ["AIza"],
	},

	// ============ SendGrid ============
	{
		id: "sendgrid-api-key",
		type: "api-key",
		severity: "critical",
		regex: /\bSG\.[a-zA-Z0-9_-]{22}\.[a-zA-Z0-9_-]{43}\b/g,
		description: "SendGrid API Key",
		keywords: ["SG."],
	},

	// ============ Twilio ============
	{
		id: "twilio-api-key",
		type: "api-key",
		severity: "critical",
		regex: /\bSK[a-f0-9]{32}\b/g,
		description: "Twilio API Key",
		keywords: ["SK"],
	},

	// ============ OpenAI ============
	{
		id: "openai-api-key",
		type: "api-key",
		severity: "critical",
		regex: /\bsk-[a-zA-Z0-9]{20}T3BlbkFJ[a-zA-Z0-9]{20}\b/g,
		description: "OpenAI API Key (Legacy)",
		keywords: ["sk-", "T3BlbkFJ"],
	},
	{
		id: "openai-api-key-new",
		type: "api-key",
		severity: "critical",
		regex: /\bsk-proj-[a-zA-Z0-9_-]{48,}\b/g,
		description: "OpenAI API Key (Project)",
		keywords: ["sk-proj-"],
	},

	// ============ Anthropic ============
	{
		id: "anthropic-api-key",
		type: "api-key",
		severity: "critical",
		regex: /\bsk-ant-[a-zA-Z0-9_-]{90,}\b/g,
		description: "Anthropic API Key",
		keywords: ["sk-ant-"],
	},

	// ============ Supabase ============
	{
		id: "supabase-anon-key",
		type: "api-key",
		severity: "low",
		regex:
			/\beyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+\b/g,
		description: "Supabase Key (may be anon or service role)",
		keywords: ["eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9"],
	},

	// ============ Vercel ============
	{
		id: "vercel-token",
		type: "api-key",
		severity: "critical",
		regex: /\b[a-zA-Z0-9]{24}\b/,
		description: "Possible Vercel Token",
		keywords: ["VERCEL_TOKEN", "vercel_token"],
		entropyThreshold: 4.0,
	},

	// ============ npm ============
	{
		id: "npm-token",
		type: "api-key",
		severity: "critical",
		regex: /\bnpm_[a-zA-Z0-9]{36}\b/g,
		description: "npm Access Token",
		keywords: ["npm_"],
	},

	// ============ Discord ============
	{
		id: "discord-token",
		type: "oauth-token",
		severity: "critical",
		regex: /\b[MN][A-Za-z\d]{23,}\.[\w-]{6}\.[\w-]{27,}\b/g,
		description: "Discord Bot Token",
		keywords: ["discord"],
		entropyThreshold: 4.0,
	},

	// ============ Generic Patterns ============
	{
		id: "generic-api-key",
		type: "api-key",
		severity: "high",
		regex:
			/(?:api[_-]?key|apikey|api[_-]?secret)[\s]*[=:][\s]*["']([a-zA-Z0-9_\-]{20,})["']/gi,
		description: "Generic API Key",
		keywords: ["api_key", "apikey", "api-key", "api_secret"],
		entropyThreshold: 3.5,
	},
	{
		id: "hardcoded-password",
		type: "password",
		severity: "high",
		regex:
			/(?:password|passwd|pwd|pass)[\s]*[=:][\s]*["']([^"'\s]{8,64})["']/gi,
		description: "Hardcoded Password",
		keywords: ["password", "passwd", "pwd"],
		entropyThreshold: 3.0,
		allowlist: [
			/\$\{.*\}/,
			/process\.env\./,
			/os\.environ/,
			/password123/i,
			/changeme/i,
			/example/i,
			/placeholder/i,
		],
	},
	{
		id: "generic-secret",
		type: "generic-secret",
		severity: "medium",
		regex:
			/(?:secret|token|auth|credential)[_-]?(?:key)?[\s]*[=:][\s]*["']([a-zA-Z0-9_\-/+=]{16,})["']/gi,
		description: "Generic Secret or Token",
		keywords: ["secret", "token", "auth", "credential"],
		entropyThreshold: 3.5,
		allowlist: [/\$\{.*\}/, /process\.env\./, /os\.environ/],
	},
	{
		id: "connection-string",
		type: "connection-string",
		severity: "critical",
		regex:
			/(?:connection[_-]?string|conn[_-]?str)[\s]*[=:][\s]*["']([^"']+@[^"']+)["']/gi,
		description: "Connection String with Credentials",
		keywords: ["connection_string", "conn_str"],
	},
];

export function getPatternsByKeyword(keyword: string): CredentialPattern[] {
	const lowerKeyword = keyword.toLowerCase();
	return CREDENTIAL_PATTERNS.filter(
		(pattern) =>
			pattern.keywords?.some((k) => k.toLowerCase().includes(lowerKeyword)) ||
			pattern.description.toLowerCase().includes(lowerKeyword),
	);
}

export function getPatternById(id: string): CredentialPattern | undefined {
	return CREDENTIAL_PATTERNS.find((p) => p.id === id);
}
