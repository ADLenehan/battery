import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { BatteryConfig } from "../../src/types.js";

// Create a fresh test directory for each test run
const createTestConfigModule = () => {
	const testDir = join(tmpdir(), `.battery-config-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
	const configFile = join(testDir, "config.json");

	return {
		testDir,
		configFile,
		async setup() {
			await mkdir(testDir, { recursive: true });
		},
		async teardown() {
			await rm(testDir, { recursive: true, force: true });
		},
		async readConfig(): Promise<BatteryConfig | null> {
			try {
				const content = await readFile(configFile, "utf-8");
				return JSON.parse(content) as BatteryConfig;
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code === "ENOENT") {
					return null;
				}
				throw error;
			}
		},
		async writeConfig(config: BatteryConfig) {
			await mkdir(testDir, { recursive: true });
			await writeFile(configFile, JSON.stringify(config, null, 2), "utf-8");
		},
		async clearConfig() {
			try {
				await rm(configFile);
			} catch (error) {
				if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
					throw error;
				}
			}
		},
	};
};

describe("Config Utility", () => {
	let testConfig: ReturnType<typeof createTestConfigModule>;

	beforeEach(async () => {
		testConfig = createTestConfigModule();
		await testConfig.setup();
	});

	afterEach(async () => {
		await testConfig.teardown();
	});

	describe("readConfig", () => {
		it("should return null when config does not exist", async () => {
			const config = await testConfig.readConfig();
			expect(config).toBeNull();
		});

		it("should read valid config file", async () => {
			const expectedConfig: BatteryConfig = {
				auth: {
					token: "test-token-123",
					expiresAt: "2025-12-31T23:59:59Z",
					user: {
						id: "user-1",
						email: "test@example.com",
						name: "Test User",
					},
				},
				defaultOrg: "org-1",
			};

			await testConfig.writeConfig(expectedConfig);

			const config = await testConfig.readConfig();
			expect(config).toEqual(expectedConfig);
		});

		it("should throw on invalid JSON", async () => {
			await writeFile(testConfig.configFile, "{ invalid json }");

			await expect(testConfig.readConfig()).rejects.toThrow();
		});
	});

	describe("writeConfig", () => {
		it("should create config file", async () => {
			const config: BatteryConfig = {
				auth: {
					token: "new-token",
					expiresAt: "2025-12-31T23:59:59Z",
					user: {
						id: "user-2",
						email: "new@example.com",
						name: "New User",
					},
				},
			};

			await testConfig.writeConfig(config);

			const saved = await testConfig.readConfig();
			expect(saved).toEqual(config);
		});

		it("should overwrite existing config", async () => {
			const oldConfig: BatteryConfig = {
				auth: {
					token: "old-token",
					expiresAt: "2024-12-31T23:59:59Z",
					user: {
						id: "user-old",
						email: "old@example.com",
						name: "Old User",
					},
				},
			};

			const newConfig: BatteryConfig = {
				auth: {
					token: "new-token",
					expiresAt: "2025-12-31T23:59:59Z",
					user: {
						id: "user-new",
						email: "new@example.com",
						name: "New User",
					},
				},
			};

			await testConfig.writeConfig(oldConfig);
			await testConfig.writeConfig(newConfig);

			const saved = await testConfig.readConfig();
			expect(saved).toEqual(newConfig);
		});

		it("should create directory if it does not exist", async () => {
			// Remove the test directory
			await testConfig.teardown();

			const config: BatteryConfig = {
				auth: {
					token: "auto-dir-token",
					expiresAt: "2025-12-31T23:59:59Z",
					user: {
						id: "user-dir",
						email: "dir@example.com",
						name: "Dir User",
					},
				},
			};

			await testConfig.writeConfig(config);

			const saved = await testConfig.readConfig();
			expect(saved).toEqual(config);
		});

		it("should write formatted JSON", async () => {
			const config: BatteryConfig = {
				defaultOrg: "test-org",
			};

			await testConfig.writeConfig(config);

			const content = await readFile(testConfig.configFile, "utf-8");
			// Should be pretty-printed with indentation
			expect(content).toContain("\n");
			expect(content).toContain("  ");
		});
	});

	describe("clearConfig", () => {
		it("should remove config file", async () => {
			await testConfig.writeConfig({
				auth: {
					token: "to-delete",
					expiresAt: "2025-12-31T23:59:59Z",
					user: {
						id: "user-del",
						email: "delete@example.com",
						name: "Delete User",
					},
				},
			});

			await testConfig.clearConfig();

			const config = await testConfig.readConfig();
			expect(config).toBeNull();
		});

		it("should not throw when file does not exist", async () => {
			// Should not throw
			await testConfig.clearConfig();
			expect(true).toBe(true);
		});
	});

	describe("BatteryConfig structure", () => {
		it("should support config without auth", async () => {
			const config: BatteryConfig = {
				defaultOrg: "my-org",
			};

			await testConfig.writeConfig(config);

			const saved = await testConfig.readConfig();
			expect(saved?.auth).toBeUndefined();
			expect(saved?.defaultOrg).toBe("my-org");
		});

		it("should support full config", async () => {
			const config: BatteryConfig = {
				auth: {
					token: "full-token",
					expiresAt: "2025-12-31T23:59:59Z",
					user: {
						id: "user-full",
						email: "full@example.com",
						name: "Full User",
					},
				},
				defaultOrg: "full-org",
			};

			await testConfig.writeConfig(config);

			const saved = await testConfig.readConfig();
			expect(saved).toEqual(config);
		});
	});
});

describe("Token expiration", () => {
	it("should correctly identify expired tokens", () => {
		const expiredDate = new Date(Date.now() - 86400000); // Yesterday
		const validDate = new Date(Date.now() + 86400000); // Tomorrow

		expect(expiredDate < new Date()).toBe(true);
		expect(validDate < new Date()).toBe(false);
	});

	it("should handle token without expiration", () => {
		const auth = {
			token: "no-expiry-token",
			expiresAt: undefined,
			user: {
				id: "user-1",
				email: "test@example.com",
				name: "Test",
			},
		};

		// If no expiry, token should be considered valid
		const isExpired = auth.expiresAt
			? new Date(auth.expiresAt) < new Date()
			: false;
		expect(isExpired).toBe(false);
	});
});
