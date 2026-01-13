import { readdir, stat } from "node:fs/promises";
import type { Dirent } from "node:fs";
import { join, relative } from "node:path";

export interface GlobOptions {
	cwd?: string;
	ignore?: string[];
	maxDepth?: number;
	onlyFiles?: boolean;
}

const DEFAULT_IGNORE = [
	"node_modules",
	".git",
	"venv",
	"__pycache__",
	".next",
	"dist",
	"build",
	".venv",
	"env",
	".env",
];

export async function glob(
	pattern: string,
	options: GlobOptions = {},
): Promise<string[]> {
	const cwd = options.cwd || process.cwd();
	const ignore = options.ignore || DEFAULT_IGNORE;
	const maxDepth = options.maxDepth ?? 10;
	const onlyFiles = options.onlyFiles ?? true;

	const files: string[] = [];
	await walkDir(cwd, "", files, {
		ignore,
		maxDepth,
		onlyFiles,
		pattern,
	});

	return files;
}

interface WalkOptions {
	ignore: string[];
	maxDepth: number;
	onlyFiles: boolean;
	pattern: string;
}

async function walkDir(
	basePath: string,
	relativePath: string,
	results: string[],
	options: WalkOptions,
	depth = 0,
): Promise<void> {
	if (depth > options.maxDepth) {
		return;
	}

	const currentPath = relativePath ? join(basePath, relativePath) : basePath;

	let entries: Dirent[];
	try {
		entries = await readdir(currentPath, { withFileTypes: true });
	} catch {
		return;
	}

	for (const entry of entries) {
		const name = entry.name;
		const entryRelativePath = relativePath
			? join(relativePath, name)
			: name;

		if (shouldIgnore(name, options.ignore)) {
			continue;
		}

		if (entry.isDirectory()) {
			if (
				!options.onlyFiles &&
				matchesPattern(entryRelativePath, options.pattern)
			) {
				results.push(entryRelativePath);
			}
			await walkDir(basePath, entryRelativePath, results, options, depth + 1);
		} else if (entry.isFile()) {
			if (matchesPattern(entryRelativePath, options.pattern)) {
				results.push(entryRelativePath);
			}
		}
	}
}

function shouldIgnore(name: string, ignorePatterns: string[]): boolean {
	for (const pattern of ignorePatterns) {
		if (pattern.includes("*")) {
			if (minimatch(name, pattern)) {
				return true;
			}
		} else if (name === pattern || name.startsWith(`${pattern}/`)) {
			return true;
		}
	}
	return false;
}

function matchesPattern(path: string, pattern: string): boolean {
	if (pattern === "**/*" || pattern === "*") {
		return true;
	}
	return minimatch(path, pattern);
}

function minimatch(path: string, pattern: string): boolean {
	const regexPattern = pattern
		.replace(/\./g, "\\.")
		.replace(/\*\*/g, "<<<GLOBSTAR>>>")
		.replace(/\*/g, "[^/]*")
		.replace(/<<<GLOBSTAR>>>/g, ".*")
		.replace(/\?/g, ".");

	const regex = new RegExp(`^${regexPattern}$`);
	return regex.test(path);
}

export function matchesGlob(path: string, patterns: string[]): boolean {
	for (const pattern of patterns) {
		if (minimatch(path, pattern)) {
			return true;
		}
	}
	return false;
}
