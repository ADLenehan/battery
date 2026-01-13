import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { BatteryConfig } from "../types.js";
import { AuthRequiredError, ConfigError } from "./errors.js";

const CONFIG_DIR = join(homedir(), ".battery");
const CONFIG_FILE = join(CONFIG_DIR, "config.json");

export function getConfigDir(): string {
	return CONFIG_DIR;
}

export function getConfigFile(): string {
	return CONFIG_FILE;
}

export async function ensureConfigDir(): Promise<void> {
	await mkdir(CONFIG_DIR, { recursive: true });
}

export async function readConfig(): Promise<BatteryConfig | null> {
	try {
		const content = await readFile(CONFIG_FILE, "utf-8");
		return JSON.parse(content) as BatteryConfig;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") {
			return null;
		}
		throw new ConfigError(`Failed to read config: ${(error as Error).message}`);
	}
}

export async function writeConfig(config: BatteryConfig): Promise<void> {
	await ensureConfigDir();
	await writeFile(CONFIG_FILE, JSON.stringify(config, null, 2), "utf-8");
}

export async function clearConfig(): Promise<void> {
	try {
		await rm(CONFIG_FILE);
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw new ConfigError(
				`Failed to clear config: ${(error as Error).message}`,
			);
		}
	}
}

export async function getAuthToken(): Promise<string | null> {
	const config = await readConfig();
	if (!config?.auth?.token) {
		return null;
	}

	// Check if token is expired
	if (config.auth.expiresAt) {
		const expiresAt = new Date(config.auth.expiresAt);
		if (expiresAt < new Date()) {
			return null;
		}
	}

	return config.auth.token;
}

export async function isAuthenticated(): Promise<boolean> {
	const token = await getAuthToken();
	return token !== null;
}

export async function requireAuth(): Promise<string> {
	const token = await getAuthToken();
	if (!token) {
		throw new AuthRequiredError();
	}
	return token;
}

export async function getUser(): Promise<BatteryConfig["auth"] | undefined> {
	const config = await readConfig();
	return config?.auth;
}
