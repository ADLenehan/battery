import { constants } from "node:fs";
import { access, readFile as nodeReadFile } from "node:fs/promises";
import { join } from "node:path";
import type { PackageJson, PyProjectToml } from "../types.js";

export async function readFile(filePath: string): Promise<string> {
	return nodeReadFile(filePath, "utf-8");
}

export async function readFileLines(filePath: string): Promise<string[]> {
	const content = await readFile(filePath);
	return content.split("\n");
}

export async function exists(filePath: string): Promise<boolean> {
	try {
		await access(filePath, constants.F_OK);
		return true;
	} catch {
		return false;
	}
}

export async function readJson<T>(filePath: string): Promise<T> {
	const content = await readFile(filePath);
	return JSON.parse(content) as T;
}

export async function readPackageJson(
	rootDir: string,
): Promise<PackageJson | undefined> {
	const filePath = join(rootDir, "package.json");
	if (!(await exists(filePath))) {
		return undefined;
	}
	try {
		return await readJson<PackageJson>(filePath);
	} catch {
		return undefined;
	}
}

export async function readRequirementsTxt(
	rootDir: string,
): Promise<string | undefined> {
	const filePath = join(rootDir, "requirements.txt");
	if (!(await exists(filePath))) {
		return undefined;
	}
	try {
		return await readFile(filePath);
	} catch {
		return undefined;
	}
}

export async function readPyProjectToml(
	rootDir: string,
): Promise<PyProjectToml | undefined> {
	const filePath = join(rootDir, "pyproject.toml");
	if (!(await exists(filePath))) {
		return undefined;
	}
	try {
		const content = await readFile(filePath);
		return parseTOML(content);
	} catch {
		return undefined;
	}
}

function parseTOML(content: string): PyProjectToml {
	const result: PyProjectToml = {};
	const lines = content.split("\n");
	let currentSection: string[] = [];

	for (const line of lines) {
		const trimmed = line.trim();

		if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
			currentSection = trimmed.slice(1, -1).split(".");
			continue;
		}

		if (trimmed.includes("=") && currentSection.length > 0) {
			const [key, ...valueParts] = trimmed.split("=");
			const keyTrimmed = key.trim();
			let value = valueParts.join("=").trim();

			if (value.startsWith('"') && value.endsWith('"')) {
				value = value.slice(1, -1);
			} else if (value.startsWith("'") && value.endsWith("'")) {
				value = value.slice(1, -1);
			}

			if (currentSection[0] === "project") {
				result.project = result.project || {};
				if (keyTrimmed === "name") {
					result.project.name = value;
				} else if (keyTrimmed === "version") {
					result.project.version = value;
				} else if (keyTrimmed === "dependencies") {
					result.project.dependencies = parseTomlArray(value);
				}
			}
		}
	}

	return result;
}

function parseTomlArray(value: string): string[] {
	if (!value.startsWith("[") || !value.endsWith("]")) {
		return [];
	}
	const inner = value.slice(1, -1);
	return inner
		.split(",")
		.map((s) => s.trim())
		.filter((s) => s.length > 0)
		.map((s) => {
			if (
				(s.startsWith('"') && s.endsWith('"')) ||
				(s.startsWith("'") && s.endsWith("'"))
			) {
				return s.slice(1, -1);
			}
			return s;
		});
}
