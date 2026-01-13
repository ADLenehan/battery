import { join } from "node:path";
import type { CredentialFinding } from "@battery/shared";
import { readFile } from "../utils/fs.js";
import { calculateShannonEntropy } from "./entropy.js";
import { CREDENTIAL_PATTERNS } from "./patterns.js";

const SENSITIVE_KEY_PATTERNS = [
	/password/i,
	/secret/i,
	/api[_-]?key/i,
	/token/i,
	/auth/i,
	/credential/i,
	/private/i,
	/access[_-]?key/i,
	/database[_-]?url/i,
	/connection[_-]?string/i,
	/^db[_-]/i,
	/[_-]key$/i,
];

const SAFE_VALUE_PATTERNS = [
	/^$/,
	/^\$\{.*\}$/,
	/^<.*>$/,
	/^your[_-]/i,
	/^example/i,
	/^placeholder/i,
	/^changeme/i,
	/^xxx+$/i,
	/^todo/i,
	/^fixme/i,
];

export async function scanEnvFiles(
	rootDir: string,
	envFiles: string[],
): Promise<CredentialFinding[]> {
	const findings: CredentialFinding[] = [];

	for (const envFile of envFiles) {
		const filePath = join(rootDir, envFile);
		try {
			const content = await readFile(filePath);
			const fileFindings = parseEnvFile(content, envFile);
			findings.push(...fileFindings);
		} catch {}
	}

	return findings;
}

function parseEnvFile(content: string, filePath: string): CredentialFinding[] {
	const findings: CredentialFinding[] = [];
	const lines = content.split("\n");

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const lineNumber = i + 1;

		if (line.trim().startsWith("#") || !line.includes("=")) {
			continue;
		}

		const match = line.match(/^([^=]+)=(.*)$/);
		if (!match) continue;

		const [, key, rawValue] = match;
		const keyTrimmed = key.trim();
		const value = rawValue.trim().replace(/^["']|["']$/g, "");

		if (isSafeValue(value)) {
			continue;
		}

		const isSensitiveKey = SENSITIVE_KEY_PATTERNS.some((p) =>
			p.test(keyTrimmed),
		);

		if (isSensitiveKey) {
			const patternMatch = findMatchingPattern(value);
			const finding: CredentialFinding = {
				type: patternMatch?.type || "generic-secret",
				source: "env-file",
				severity:
					patternMatch?.severity || determineSeverity(keyTrimmed, value),
				file: filePath,
				line: lineNumber,
				column: line.indexOf("=") + 2,
				key: keyTrimmed,
				value: maskValue(value),
				pattern: patternMatch?.id || "env-sensitive-key",
				suggestion: `Move ${keyTrimmed} to Battery vault and reference via environment injection`,
				canAutoFix: true,
			};
			findings.push(finding);
			continue;
		}

		for (const pattern of CREDENTIAL_PATTERNS) {
			pattern.regex.lastIndex = 0;
			const regexMatch = pattern.regex.exec(value);

			if (regexMatch) {
				if (pattern.entropyThreshold) {
					const matchedValue = regexMatch[1] || regexMatch[0];
					const entropy = calculateShannonEntropy(matchedValue);
					if (entropy < pattern.entropyThreshold) {
						continue;
					}
				}

				findings.push({
					type: pattern.type,
					source: "env-file",
					severity: pattern.severity,
					file: filePath,
					line: lineNumber,
					column: line.indexOf(regexMatch[0]) + 1,
					key: keyTrimmed,
					value: maskValue(value),
					pattern: pattern.id,
					suggestion: `Move ${keyTrimmed} to Battery vault`,
					canAutoFix: true,
				});
				break;
			}
		}
	}

	return findings;
}

function isSafeValue(value: string): boolean {
	return SAFE_VALUE_PATTERNS.some((p) => p.test(value));
}

function findMatchingPattern(value: string): {
	type: CredentialFinding["type"];
	severity: CredentialFinding["severity"];
	id: string;
} | null {
	for (const pattern of CREDENTIAL_PATTERNS) {
		pattern.regex.lastIndex = 0;
		if (pattern.regex.test(value)) {
			return { type: pattern.type, severity: pattern.severity, id: pattern.id };
		}
	}
	return null;
}

function determineSeverity(
	key: string,
	value: string,
): CredentialFinding["severity"] {
	const keyLower = key.toLowerCase();

	if (
		keyLower.includes("production") ||
		keyLower.includes("prod") ||
		keyLower.includes("live")
	) {
		return "critical";
	}

	if (
		keyLower.includes("secret") ||
		keyLower.includes("private") ||
		keyLower.includes("password")
	) {
		return "high";
	}

	const entropy = calculateShannonEntropy(value);
	if (entropy > 4.0 && value.length > 20) {
		return "high";
	}

	return "medium";
}

function maskValue(value: string): string {
	if (value.length <= 8) {
		return "*".repeat(value.length);
	}
	const visibleChars = Math.min(4, Math.floor(value.length * 0.2));
	return (
		value.slice(0, visibleChars) +
		"*".repeat(value.length - visibleChars * 2) +
		value.slice(-visibleChars)
	);
}
