import { join } from "node:path";
import type {
	CredentialFinding,
	CredentialScanResult,
	CredentialSeverity,
	ScanOptions,
} from "@battery/shared";
import { readFile } from "../utils/fs.js";
import { glob, matchesGlob } from "../utils/glob.js";
import { calculateShannonEntropy } from "./entropy.js";
import { scanEnvFiles } from "./env-parser.js";
import { CREDENTIAL_PATTERNS } from "./patterns.js";

const ENV_FILE_PATTERNS = [
	".env",
	".env.*",
	"**/.env",
	"**/.env.*",
	"env.local",
	"env.production",
	"env.development",
];

const SOURCE_EXTENSIONS = [
	".js",
	".ts",
	".jsx",
	".tsx",
	".py",
	".json",
	".yaml",
	".yml",
	".toml",
	".xml",
	".properties",
];

const DEFAULT_EXCLUDE = [
	"node_modules/**",
	".git/**",
	"venv/**",
	"__pycache__/**",
	"dist/**",
	"build/**",
	".next/**",
	".svelte-kit/**",
	"*.min.js",
	"*.map",
	"*.lock",
	"package-lock.json",
	"pnpm-lock.yaml",
	"yarn.lock",
	"coverage/**",
	".nyc_output/**",
];

const MAX_FILE_SIZE = 1024 * 1024;

export async function scanCredentials(
	rootDir: string,
	options: ScanOptions = {},
): Promise<CredentialScanResult> {
	const excludePatterns = [
		...DEFAULT_EXCLUDE,
		...(options.excludePatterns || []),
	];
	const maxFileSize = options.maxFileSize || MAX_FILE_SIZE;

	const allFiles = await glob("**/*", {
		cwd: rootDir,
		ignore: excludePatterns,
		onlyFiles: true,
	});

	const envFiles = allFiles.filter((f) => isEnvFile(f));
	const envFindings = await scanEnvFiles(rootDir, envFiles);

	const sourceFiles = allFiles.filter(
		(f) => SOURCE_EXTENSIONS.some((ext) => f.endsWith(ext)) && !isEnvFile(f),
	);
	const hardcodedFindings = await scanSourceFiles(
		rootDir,
		sourceFiles,
		maxFileSize,
	);

	const allFindings = [...envFindings, ...hardcodedFindings];
	const summary = buildSummary(allFindings);

	return {
		envFiles: envFindings,
		hardcodedSecrets: hardcodedFindings,
		configFiles: [],
		summary,
	};
}

function isEnvFile(filePath: string): boolean {
	const fileName = filePath.split("/").pop() || "";
	return (
		fileName.startsWith(".env") ||
		fileName === "env.local" ||
		fileName === "env.production" ||
		fileName === "env.development"
	);
}

async function scanSourceFiles(
	rootDir: string,
	files: string[],
	maxFileSize: number,
): Promise<CredentialFinding[]> {
	const findings: CredentialFinding[] = [];

	for (const file of files) {
		const filePath = join(rootDir, file);
		try {
			const content = await readFile(filePath);

			if (content.length > maxFileSize) {
				continue;
			}

			const fileFindings = scanFileContent(content, file);
			findings.push(...fileFindings);
		} catch {}
	}

	return findings;
}

function scanFileContent(
	content: string,
	filePath: string,
): CredentialFinding[] {
	const findings: CredentialFinding[] = [];
	const lines = content.split("\n");

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const lineNumber = i + 1;

		if (isCommentLine(line, filePath)) {
			continue;
		}

		for (const pattern of CREDENTIAL_PATTERNS) {
			pattern.regex.lastIndex = 0;

			const regexCopy = new RegExp(pattern.regex.source, pattern.regex.flags);
			const match = regexCopy.exec(line);

			if (match === null) {
				continue;
			}

			const matchedValue = match[1] || match[0];

			if (pattern.allowlist) {
				const isAllowlisted = pattern.allowlist.some((allowPattern) =>
					allowPattern.test(line),
				);
				if (isAllowlisted) continue;
			}

			if (pattern.entropyThreshold) {
				const entropy = calculateShannonEntropy(matchedValue);
				if (entropy < pattern.entropyThreshold) continue;
			}

			if (isLikelyFalsePositive(line, matchedValue, filePath)) {
				continue;
			}

			const key = extractKeyFromContext(line, match.index);

			findings.push({
				type: pattern.type,
				source: "hardcoded",
				severity: pattern.severity,
				file: filePath,
				line: lineNumber,
				column: match.index + 1,
				key: key || pattern.description,
				value: maskValue(matchedValue),
				pattern: pattern.id,
				suggestion: `Replace hardcoded ${pattern.description.toLowerCase()} with environment variable`,
				canAutoFix: false,
			});

			break;
		}
	}

	return deduplicateFindings(findings);
}

function isCommentLine(line: string, filePath: string): boolean {
	const trimmed = line.trim();

	if (trimmed.startsWith("//") || trimmed.startsWith("#")) {
		return true;
	}

	if (trimmed.startsWith("*") || trimmed.startsWith("/*")) {
		return true;
	}

	if (filePath.endsWith(".py") && trimmed.startsWith('"""')) {
		return true;
	}

	return false;
}

function isLikelyFalsePositive(
	line: string,
	value: string,
	filePath: string,
): boolean {
	const lineLower = line.toLowerCase();

	if (lineLower.includes("example") || lineLower.includes("sample")) {
		return true;
	}

	if (lineLower.includes("test") && !lineLower.includes("sk_test_")) {
		if (filePath.includes("test") || filePath.includes("spec")) {
			return true;
		}
	}

	if (
		lineLower.includes("placeholder") ||
		lineLower.includes("your_") ||
		lineLower.includes("your-")
	) {
		return true;
	}

	if (
		line.includes("process.env") ||
		line.includes("os.environ") ||
		line.includes("${")
	) {
		return true;
	}

	if (filePath.endsWith(".md") || filePath.endsWith(".txt")) {
		return true;
	}

	return false;
}

function extractKeyFromContext(
	line: string,
	matchIndex: number,
): string | null {
	const beforeMatch = line.slice(0, matchIndex);

	const assignmentMatch = beforeMatch.match(
		/(?:const|let|var|export)?\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*[=:]\s*["']?$/,
	);
	if (assignmentMatch) {
		return assignmentMatch[1];
	}

	const keyValueMatch = beforeMatch.match(
		/["']?([a-zA-Z_][a-zA-Z0-9_]*)["']?\s*[=:]\s*["']?$/,
	);
	if (keyValueMatch) {
		return keyValueMatch[1];
	}

	return null;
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

function deduplicateFindings(
	findings: CredentialFinding[],
): CredentialFinding[] {
	const seen = new Set<string>();
	return findings.filter((finding) => {
		const key = `${finding.file}:${finding.line}:${finding.pattern}`;
		if (seen.has(key)) return false;
		seen.add(key);
		return true;
	});
}

function buildSummary(
	findings: CredentialFinding[],
): CredentialScanResult["summary"] {
	const bySeverity: Record<CredentialSeverity, number> = {
		critical: 0,
		high: 0,
		medium: 0,
		low: 0,
	};

	let autoFixable = 0;

	for (const finding of findings) {
		bySeverity[finding.severity]++;
		if (finding.canAutoFix) autoFixable++;
	}

	return {
		total: findings.length,
		bySeverity,
		autoFixable,
		manualFixRequired: findings.length - autoFixable,
	};
}
