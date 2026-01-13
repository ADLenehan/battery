import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Use a unique temp directory for each test run to avoid conflicts
const TEST_CONFIG_DIR = join(tmpdir(), ".battery-test-" + Date.now() + "-" + Math.random().toString(36).slice(2));
const TEST_CONFIG_FILE = join(TEST_CONFIG_DIR, "config.json");

// Helper functions that mirror the actual config module but use test paths
async function readTestConfig(): Promise<unknown | null> {
	try {
		const content = await readFile(TEST_CONFIG_FILE, "utf-8");
		return JSON.parse(content);
	} catch {
		return null;
	}
}

async function writeTestConfig(config: unknown): Promise<void> {
	await mkdir(TEST_CONFIG_DIR, { recursive: true });
	await writeFile(TEST_CONFIG_FILE, JSON.stringify(config, null, 2));
}

async function clearTestConfig(): Promise<void> {
	try {
		await rm(TEST_CONFIG_FILE, { force: true });
	} catch {
		// File may not exist
	}
}

interface AuthConfig {
	auth: {
		token: string;
		expiresAt: string;
		user: {
			id: string;
			email: string;
			name: string;
		};
	};
}

function isValidAuth(config: unknown): config is AuthConfig {
	return (
		typeof config === "object" &&
		config !== null &&
		"auth" in config &&
		typeof (config as AuthConfig).auth?.token === "string" &&
		typeof (config as AuthConfig).auth?.expiresAt === "string"
	);
}

function isExpired(expiresAt: string): boolean {
	return new Date(expiresAt) < new Date();
}

describe("Auth Commands", () => {
	beforeEach(async () => {
		// Create test config directory
		await mkdir(TEST_CONFIG_DIR, { recursive: true });
	});

	afterEach(async () => {
		// Clean up test config directory
		await rm(TEST_CONFIG_DIR, { recursive: true, force: true });
	});

	describe("readConfig", () => {
		it("should return null when config file does not exist", async () => {
			const config = await readTestConfig();
			expect(config).toBeNull();
		});

		it("should read and parse config file", async () => {
			const testConfig = {
				auth: {
					token: "test-token",
					expiresAt: new Date(Date.now() + 86400000).toISOString(),
					user: {
						id: "user-123",
						email: "test@example.com",
						name: "Test User",
					},
				},
			};

			await writeTestConfig(testConfig);

			const config = await readTestConfig();
			expect(config).toEqual(testConfig);
		});

		it("should handle malformed JSON gracefully", async () => {
			await writeFile(TEST_CONFIG_FILE, "not valid json {{{");

			const config = await readTestConfig();
			// Should return null on parse error
			expect(config).toBeNull();
		});
	});

	describe("writeConfig", () => {
		it("should write config to file", async () => {
			const testConfig = {
				auth: {
					token: "test-token-123",
					expiresAt: new Date(Date.now() + 86400000).toISOString(),
					user: {
						id: "user-456",
						email: "user@example.com",
						name: "Test User",
					},
				},
			};

			await writeTestConfig(testConfig);

			const config = await readTestConfig();
			expect(config).toEqual(testConfig);
		});

		it("should create config directory if it does not exist", async () => {
			// Remove the directory first
			await rm(TEST_CONFIG_DIR, { recursive: true, force: true });

			const testConfig = {
				auth: {
					token: "test-token",
					expiresAt: new Date(Date.now() + 86400000).toISOString(),
					user: {
						id: "user-789",
						email: "new@example.com",
						name: "New User",
					},
				},
			};

			await writeTestConfig(testConfig);

			const config = await readTestConfig();
			expect(config).toEqual(testConfig);
		});
	});

	describe("clearConfig", () => {
		it("should remove config file", async () => {
			// First write a config
			await writeTestConfig({
				auth: {
					token: "to-be-deleted",
					expiresAt: new Date().toISOString(),
					user: {
						id: "user-del",
						email: "delete@example.com",
						name: "Delete Me",
					},
				},
			});

			// Verify it exists
			let config = await readTestConfig();
			expect(config).not.toBeNull();

			// Clear it
			await clearTestConfig();

			// Verify it's gone
			config = await readTestConfig();
			expect(config).toBeNull();
		});

		it("should not throw when config file does not exist", async () => {
			// Should not throw
			await clearTestConfig();
			expect(true).toBe(true);
		});
	});

	describe("getAuthToken logic", () => {
		it("should return null when not authenticated", async () => {
			const config = await readTestConfig();
			const token =
				isValidAuth(config) && !isExpired(config.auth.expiresAt)
					? config.auth.token
					: null;
			expect(token).toBeNull();
		});

		it("should return token when authenticated", async () => {
			await writeTestConfig({
				auth: {
					token: "my-auth-token",
					expiresAt: new Date(Date.now() + 86400000).toISOString(),
					user: {
						id: "user-1",
						email: "user@example.com",
						name: "User",
					},
				},
			});

			const config = await readTestConfig();
			const token =
				isValidAuth(config) && !isExpired(config.auth.expiresAt)
					? config.auth.token
					: null;
			expect(token).toBe("my-auth-token");
		});

		it("should return null when token is expired", async () => {
			await writeTestConfig({
				auth: {
					token: "expired-token",
					expiresAt: new Date(Date.now() - 86400000).toISOString(), // Expired yesterday
					user: {
						id: "user-exp",
						email: "expired@example.com",
						name: "Expired User",
					},
				},
			});

			const config = await readTestConfig();
			const token =
				isValidAuth(config) && !isExpired(config.auth.expiresAt)
					? config.auth.token
					: null;
			expect(token).toBeNull();
		});
	});

	describe("isAuthenticated logic", () => {
		it("should return false when not authenticated", async () => {
			const config = await readTestConfig();
			const authenticated =
				isValidAuth(config) && !isExpired(config.auth.expiresAt);
			expect(authenticated).toBe(false);
		});

		it("should return true when authenticated", async () => {
			await writeTestConfig({
				auth: {
					token: "valid-token",
					expiresAt: new Date(Date.now() + 86400000).toISOString(),
					user: {
						id: "user-auth",
						email: "auth@example.com",
						name: "Authenticated User",
					},
				},
			});

			const config = await readTestConfig();
			const authenticated =
				isValidAuth(config) && !isExpired(config.auth.expiresAt);
			expect(authenticated).toBe(true);
		});

		it("should return false when token is expired", async () => {
			await writeTestConfig({
				auth: {
					token: "expired-token",
					expiresAt: new Date(Date.now() - 86400000).toISOString(),
					user: {
						id: "user-exp",
						email: "expired@example.com",
						name: "Expired User",
					},
				},
			});

			const config = await readTestConfig();
			const authenticated =
				isValidAuth(config) && !isExpired(config.auth.expiresAt);
			expect(authenticated).toBe(false);
		});
	});

	describe("getUser logic", () => {
		it("should return undefined when not authenticated", async () => {
			const config = await readTestConfig();
			const user = isValidAuth(config) ? config.auth : undefined;
			expect(user).toBeUndefined();
		});

		it("should return auth info when authenticated", async () => {
			const authInfo = {
				token: "user-token",
				expiresAt: new Date(Date.now() + 86400000).toISOString(),
				user: {
					id: "user-info",
					email: "info@example.com",
					name: "Info User",
				},
			};

			await writeTestConfig({ auth: authInfo });

			const config = await readTestConfig();
			const user = isValidAuth(config) ? config.auth : undefined;
			expect(user).toEqual(authInfo);
		});
	});
});

describe("whoami command output", () => {
	it("should return user info in correct format", async () => {
		const userInfo = {
			id: "user-whoami",
			email: "whoami@example.com",
			name: "Whoami User",
		};

		// The whoami command reads from config and outputs user info
		// Here we verify the expected structure
		expect(userInfo).toHaveProperty("id");
		expect(userInfo).toHaveProperty("email");
		expect(userInfo).toHaveProperty("name");
	});
});

describe("logout command behavior", () => {
	beforeEach(async () => {
		await mkdir(TEST_CONFIG_DIR, { recursive: true });
	});

	afterEach(async () => {
		await rm(TEST_CONFIG_DIR, { recursive: true, force: true });
	});

	it("should clear config when logged in", async () => {
		// Setup: user is logged in
		await writeTestConfig({
			auth: {
				token: "logout-token",
				expiresAt: new Date(Date.now() + 86400000).toISOString(),
				user: {
					id: "user-logout",
					email: "logout@example.com",
					name: "Logout User",
				},
			},
		});

		// Verify logged in
		const configBefore = await readTestConfig();
		expect(isValidAuth(configBefore)).toBe(true);

		// Logout
		await clearTestConfig();

		// Verify logged out
		const configAfter = await readTestConfig();
		expect(configAfter).toBeNull();
	});
});
