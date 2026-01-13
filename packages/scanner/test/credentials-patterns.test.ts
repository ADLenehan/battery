import { describe, expect, it } from "vitest";
import {
	CREDENTIAL_PATTERNS,
	getPatternById,
	getPatternsByKeyword,
} from "../src/credentials/patterns.js";

describe("CREDENTIAL_PATTERNS", () => {
	describe("Pattern structure", () => {
		it("should have all required fields for each pattern", () => {
			for (const pattern of CREDENTIAL_PATTERNS) {
				expect(pattern.id).toBeDefined();
				expect(pattern.type).toBeDefined();
				expect(pattern.severity).toBeDefined();
				expect(pattern.regex).toBeDefined();
				expect(pattern.description).toBeDefined();
			}
		});

		it("should have unique IDs", () => {
			const ids = CREDENTIAL_PATTERNS.map((p) => p.id);
			const uniqueIds = new Set(ids);
			expect(uniqueIds.size).toBe(ids.length);
		});

		it("should have valid severity levels", () => {
			const validSeverities = ["critical", "high", "medium", "low"];
			for (const pattern of CREDENTIAL_PATTERNS) {
				expect(validSeverities).toContain(pattern.severity);
			}
		});
	});

	describe("AWS patterns", () => {
		const awsAccessKeyPattern = getPatternById("aws-access-key");

		it("should detect AWS Access Key ID (AKIA prefix)", () => {
			// Pattern: (prefix)[A-Z0-9]{16} - prefix is 4 chars, then 16 more = 20 total
			const testKey = "AKIAIOSFODNN7EXAMPLE"; // 20 chars total
			expect(testKey).toMatch(awsAccessKeyPattern!.regex);
		});

		it("should detect AWS Access Key ID (ASIA prefix)", () => {
			// ASIA prefix (4 chars) + exactly 16 uppercase chars = 20 total
			const testKey = "ASIAIWOSFODNN7EXAMPL"; // 20 chars total
			expect(testKey).toMatch(awsAccessKeyPattern!.regex);
		});

		it("should not match invalid AWS keys", () => {
			const invalidKeys = [
				"AKIA123", // Too short
				"INVALID1234567890123", // Wrong prefix
				"akiaiosfodnn7example", // Lowercase
			];
			for (const key of invalidKeys) {
				expect(key).not.toMatch(awsAccessKeyPattern!.regex);
			}
		});
	});

	describe("GitHub patterns", () => {
		const githubTokenPattern = getPatternById("github-token");
		const fineGrainedPattern = getPatternById("github-fine-grained-token");

		it("should detect GitHub Personal Access Token (ghp_)", () => {
			const testToken = "ghp_aBcDeFgHiJkLmNoPqRsTuVwXyZ1234567890";
			expect(testToken).toMatch(githubTokenPattern!.regex);
		});

		it("should detect GitHub OAuth Token (gho_)", () => {
			const testToken = "gho_aBcDeFgHiJkLmNoPqRsTuVwXyZ1234567890";
			expect(testToken).toMatch(githubTokenPattern!.regex);
		});

		it("should detect GitHub fine-grained PAT", () => {
			// Pattern requires exactly 22 chars then underscore then 59 chars
			const testToken =
				"github_pat_12345678901234567890ab_12345678901234567890123456789012345678901234567890123456789";
			expect(testToken).toMatch(fineGrainedPattern!.regex);
		});

		it("should not match invalid GitHub tokens", () => {
			const invalidTokens = [
				"ghp_short", // Too short
				"not_a_token",
			];
			for (const token of invalidTokens) {
				expect(token).not.toMatch(githubTokenPattern!.regex);
			}
		});
	});

	describe("Stripe patterns", () => {
		const stripeSecretPattern = getPatternById("stripe-secret-key");

		it("should detect Stripe live secret key", () => {
			const testKey = "sk_test_FAKEFAKEFAKEFAKEFAKEFAKE12";
			expect(testKey).toMatch(stripeSecretPattern!.regex);
		});

		it("should detect Stripe test secret key", () => {
			const testKey = "sk_test_1234567890abcdefghijklmnop";
			expect(testKey).toMatch(stripeSecretPattern!.regex);
		});

		it("should not match Stripe publishable keys (not secrets)", () => {
			const publishableKey = "pk_live_1234567890abcdefghijklmnop";
			expect(publishableKey).not.toMatch(stripeSecretPattern!.regex);
		});
	});

	describe("Database URL patterns", () => {
		const dbUrlPattern = getPatternById("database-url");

		it("should detect PostgreSQL URL", () => {
			const url = "postgres://user:password@localhost:5432/mydb";
			expect(url).toMatch(dbUrlPattern!.regex);
		});

		it("should detect MySQL URL", () => {
			const url = "mysql://root:secret@localhost:3306/database";
			expect(url).toMatch(dbUrlPattern!.regex);
		});

		it("should detect MongoDB URL", () => {
			const url = "mongodb://admin:password123@cluster.mongodb.net/myapp";
			expect(url).toMatch(dbUrlPattern!.regex);
		});

		it("should detect MongoDB+SRV URL", () => {
			const url = "mongodb+srv://admin:password@cluster.mongodb.net/myapp";
			expect(url).toMatch(dbUrlPattern!.regex);
		});

		it("should detect Redis URL", () => {
			const url = "redis://default:redispassword@localhost:6379";
			expect(url).toMatch(dbUrlPattern!.regex);
		});

		it("should not match URLs without credentials", () => {
			const urlWithoutCreds = "postgres://localhost:5432/mydb";
			expect(urlWithoutCreds).not.toMatch(dbUrlPattern!.regex);
		});
	});

	describe("Private key patterns", () => {
		const privateKeyPattern = getPatternById("private-key");

		it("should detect RSA private key header", () => {
			const header = "-----BEGIN RSA PRIVATE KEY-----";
			expect(header).toMatch(privateKeyPattern!.regex);
		});

		it("should detect generic private key header", () => {
			const header = "-----BEGIN PRIVATE KEY-----";
			expect(header).toMatch(privateKeyPattern!.regex);
		});

		it("should detect EC private key header", () => {
			const header = "-----BEGIN EC PRIVATE KEY-----";
			expect(header).toMatch(privateKeyPattern!.regex);
		});

		it("should detect OPENSSH private key header", () => {
			const header = "-----BEGIN OPENSSH PRIVATE KEY-----";
			expect(header).toMatch(privateKeyPattern!.regex);
		});
	});

	describe("JWT patterns", () => {
		const jwtPattern = getPatternById("jwt-token");

		it("should detect valid JWT", () => {
			// A valid JWT structure (header.payload.signature)
			const jwt =
				"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";
			expect(jwt).toMatch(jwtPattern!.regex);
		});

		it("should not match invalid JWT structure", () => {
			const invalidJwts = [
				"not.a.jwt",
				"eyJonly_one_part",
				"random_string_here",
			];
			for (const invalid of invalidJwts) {
				expect(invalid).not.toMatch(jwtPattern!.regex);
			}
		});
	});

	describe("Slack patterns", () => {
		const slackTokenPattern = getPatternById("slack-token");
		const slackWebhookPattern = getPatternById("slack-webhook");

		it("should detect Slack bot token", () => {
			const token = "xoxb-" + "0".repeat(10) + "-" + "0".repeat(13) + "-" + "F".repeat(24);
			expect(token).toMatch(slackTokenPattern!.regex);
		});

		it("should detect Slack webhook URL", () => {
			const webhook =
				"https://hooks.slack.com/services/T12345678/B87654321/abcdefghijklmnopqrstuv";
			expect(webhook).toMatch(slackWebhookPattern!.regex);
		});
	});

	describe("Google API key patterns", () => {
		const googlePattern = getPatternById("google-api-key");

		it("should detect Google API key", () => {
			const key = "AIzaSyDaGmWKa4JsXZ-HjGw7ISLn_3namBGewQe";
			expect(key).toMatch(googlePattern!.regex);
		});

		it("should not match invalid format", () => {
			const invalid = "NotAGoogleKey12345678901234567890";
			expect(invalid).not.toMatch(googlePattern!.regex);
		});
	});

	describe("SendGrid patterns", () => {
		const sendgridPattern = getPatternById("sendgrid-api-key");

		it("should detect SendGrid API key", () => {
			// Pattern requires: SG. + 22 chars + . + 43 chars
			const key =
				"SG.1234567890123456789012.1234567890123456789012345678901234567890123";
			expect(key).toMatch(sendgridPattern!.regex);
		});
	});

	describe("OpenAI patterns", () => {
		const openaiPattern = getPatternById("openai-api-key");
		const openaiNewPattern = getPatternById("openai-api-key-new");

		it("should detect legacy OpenAI API key", () => {
			const key = "sk-" + "F".repeat(20) + "T3BlbkFJ" + "F".repeat(20);
			expect(key).toMatch(openaiPattern!.regex);
		});

		it("should detect new OpenAI project key", () => {
			const key = "sk-proj-" + "a".repeat(48);
			expect(key).toMatch(openaiNewPattern!.regex);
		});
	});

	describe("Anthropic patterns", () => {
		const anthropicPattern = getPatternById("anthropic-api-key");

		it("should detect Anthropic API key", () => {
			const key = "sk-ant-" + "a".repeat(90);
			expect(key).toMatch(anthropicPattern!.regex);
		});
	});

	describe("npm token patterns", () => {
		const npmPattern = getPatternById("npm-token");

		it("should detect npm access token", () => {
			const token = "npm_1234567890abcdefghijklmnopqrstuvwxyz";
			expect(token).toMatch(npmPattern!.regex);
		});
	});

	describe("Generic patterns", () => {
		const genericApiKeyPattern = getPatternById("generic-api-key");
		const hardcodedPasswordPattern = getPatternById("hardcoded-password");
		const genericSecretPattern = getPatternById("generic-secret");

		it("should detect generic API key assignment", () => {
			const code = 'api_key = "12345678901234567890abcd"';
			expect(code).toMatch(genericApiKeyPattern!.regex);
		});

		it("should detect hardcoded password", () => {
			const code = 'password = "MySecretPassword123!"';
			expect(code).toMatch(hardcodedPasswordPattern!.regex);
		});

		it("should detect generic secret", () => {
			const code = 'secret_key = "abcdef1234567890abcdef"';
			expect(code).toMatch(genericSecretPattern!.regex);
		});
	});
});

describe("Pattern helper functions", () => {
	describe("getPatternById", () => {
		it("should return pattern for valid ID", () => {
			const pattern = getPatternById("aws-access-key");
			expect(pattern).toBeDefined();
			expect(pattern?.id).toBe("aws-access-key");
		});

		it("should return undefined for invalid ID", () => {
			const pattern = getPatternById("non-existent-pattern");
			expect(pattern).toBeUndefined();
		});
	});

	describe("getPatternsByKeyword", () => {
		it("should find patterns by keyword", () => {
			const awsPatterns = getPatternsByKeyword("aws");
			expect(awsPatterns.length).toBeGreaterThan(0);
			expect(awsPatterns.every((p) => p.id.includes("aws"))).toBe(true);
		});

		it("should find patterns by description keyword", () => {
			const privateKeyPatterns = getPatternsByKeyword("private key");
			expect(privateKeyPatterns.length).toBeGreaterThan(0);
		});

		it("should return empty array for no matches", () => {
			const patterns = getPatternsByKeyword("nonexistentkeyword12345");
			expect(patterns).toEqual([]);
		});

		it("should be case-insensitive", () => {
			const patterns1 = getPatternsByKeyword("AWS");
			const patterns2 = getPatternsByKeyword("aws");
			expect(patterns1.length).toBe(patterns2.length);
		});
	});
});

describe("False positive prevention", () => {
	describe("Allowlist patterns", () => {
		const hardcodedPasswordPattern = getPatternById("hardcoded-password");

		it("should have allowlist for common false positives", () => {
			expect(hardcodedPasswordPattern?.allowlist).toBeDefined();
			expect(hardcodedPasswordPattern?.allowlist?.length).toBeGreaterThan(0);
		});

		it("should filter environment variable references", () => {
			const allowlist = hardcodedPasswordPattern?.allowlist ?? [];
			const envVarPattern = allowlist.find(
				(p) => p.toString().includes("process.env") || p.toString().includes("\\$\\{"),
			);
			expect(envVarPattern).toBeDefined();
		});

		it("should filter example/placeholder values", () => {
			const allowlist = hardcodedPasswordPattern?.allowlist ?? [];
			const examplePattern = allowlist.find(
				(p) =>
					p.toString().includes("example") ||
					p.toString().includes("placeholder"),
			);
			expect(examplePattern).toBeDefined();
		});
	});

	describe("Entropy thresholds", () => {
		it("should have entropy threshold for JWT pattern", () => {
			const jwtPattern = getPatternById("jwt-token");
			expect(jwtPattern?.entropyThreshold).toBeDefined();
		});

		it("should have entropy threshold for generic API key", () => {
			const pattern = getPatternById("generic-api-key");
			expect(pattern?.entropyThreshold).toBeDefined();
		});

		it("should have entropy threshold for hardcoded password", () => {
			const pattern = getPatternById("hardcoded-password");
			expect(pattern?.entropyThreshold).toBeDefined();
		});
	});
});

describe("Pattern coverage", () => {
	it("should cover all major cloud providers", () => {
		const providers = ["aws", "google"];
		for (const provider of providers) {
			const patterns = getPatternsByKeyword(provider);
			expect(patterns.length).toBeGreaterThan(0);
		}
	});

	it("should cover common API services", () => {
		const services = [
			"stripe",
			"sendgrid",
			"slack",
			"github",
			"openai",
			"anthropic",
		];
		for (const service of services) {
			const patterns = getPatternsByKeyword(service);
			expect(patterns.length).toBeGreaterThan(0);
		}
	});

	it("should cover database credentials", () => {
		const pattern = getPatternById("database-url");
		expect(pattern).toBeDefined();
		expect(pattern?.description).toContain("Database");
	});

	it("should cover private keys", () => {
		const pattern = getPatternById("private-key");
		expect(pattern).toBeDefined();
	});
});
