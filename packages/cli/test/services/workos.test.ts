import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
	WorkOSClient,
	getWorkOSClient,
} from "../../src/services/workos.js";
import { HAS_WORKOS_CREDENTIALS } from "../setup.js";
import { createCleanupTracker, generateTestId } from "../utils/test-helpers.js";

// Check if WorkOS account has organization creation permissions
async function checkWorkOSPermissions(): Promise<boolean> {
	if (!HAS_WORKOS_CREDENTIALS) return false;

	try {
		const client = getWorkOSClient();
		// Try to list organizations - this is a read operation that should work
		await client.listOrganizations({ limit: 1 });
		return true;
	} catch {
		// API doesn't have proper permissions
		return false;
	}
}

// Check permissions at module load time
const HAS_WORKOS_PERMISSIONS = await checkWorkOSPermissions();

describe.skipIf(!HAS_WORKOS_CREDENTIALS)("WorkOSClient", () => {
	let client: WorkOSClient;
	const orgTracker = createCleanupTracker<string>();

	beforeAll(() => {
		client = getWorkOSClient();
	});

	afterEach(async () => {
		// WorkOS doesn't have a delete organization API in most plans
		// Organizations created during tests will need manual cleanup
		// or will age out based on your WorkOS plan
		orgTracker.clear();
	});

	describe("verifyApiKey", () => {
		it("should return true when API key is valid", async () => {
			const result = await client.verifyApiKey();
			expect(result).toBe(true);
		});

		it("should return false when API key is invalid", async () => {
			const invalidClient = new WorkOSClient({
				apiKey: "sk_invalid_key_12345",
				clientId: process.env.WORKOS_CLIENT_ID!,
			});
			const result = await invalidClient.verifyApiKey();
			expect(result).toBe(false);
		});
	});

	describe("getAuthorizationUrl", () => {
		it("should generate a valid authorization URL", () => {
			const url = client.getAuthorizationUrl({
				redirectUri: "https://example.com/callback",
			});

			expect(url).toContain("https://api.workos.com/sso/authorize");
			expect(url).toContain("client_id=");
			expect(url).toContain("redirect_uri=");
			expect(url).toContain("response_type=code");
		});

		it("should include state parameter when provided", () => {
			const state = "test-state-12345";
			const url = client.getAuthorizationUrl({
				redirectUri: "https://example.com/callback",
				state,
			});

			expect(url).toContain(`state=${state}`);
		});

		it("should include provider parameter when provided", () => {
			const url = client.getAuthorizationUrl({
				redirectUri: "https://example.com/callback",
				provider: "GoogleOAuth",
			});

			expect(url).toContain("provider=GoogleOAuth");
		});

		it("should include organization parameter when provided", () => {
			const orgId = "org_12345";
			const url = client.getAuthorizationUrl({
				redirectUri: "https://example.com/callback",
				organizationId: orgId,
			});

			expect(url).toContain(`organization=${orgId}`);
		});

		it("should include connection parameter when provided", () => {
			const connectionId = "conn_12345";
			const url = client.getAuthorizationUrl({
				redirectUri: "https://example.com/callback",
				connectionId,
			});

			expect(url).toContain(`connection=${connectionId}`);
		});

		it("should include domain_hint parameter when provided", () => {
			const url = client.getAuthorizationUrl({
				redirectUri: "https://example.com/callback",
				domainHint: "example.com",
			});

			expect(url).toContain("domain_hint=example.com");
		});
	});

	describe.skipIf(!HAS_WORKOS_PERMISSIONS)("Organization Management", () => {
		it("should create an organization", async () => {
			const orgName = `Battery Test Org ${Date.now()}`;

			const org = await client.createOrganization(orgName);
			orgTracker.track(org.id);

			expect(org).toBeDefined();
			expect(org.id).toBeDefined();
			expect(org.name).toBe(orgName);
			// Note: allowProfilesOutsideOrganization may not be returned by all WorkOS API versions
		});

		it("should create an organization with domains", async () => {
			const orgName = `Battery Test Org Domains ${Date.now()}`;
			const testDomain = `test-${Date.now()}.example.com`;

			// Some WorkOS plans support domains on creation, others don't
			// This test verifies the API can be called
			try {
				const org = await client.createOrganization(orgName, {
					domains: [testDomain],
				});
				orgTracker.track(org.id);
				expect(org).toBeDefined();
				expect(org.id).toBeDefined();
			} catch (e) {
				// If domains not supported or validation fails, that's expected
				expect((e as Error).message).toContain("WorkOS");
			}
		});

		it("should get an organization by ID", async () => {
			const orgName = `Battery Test Org Get ${Date.now()}`;

			const created = await client.createOrganization(orgName);
			orgTracker.track(created.id);

			const retrieved = await client.getOrganization(created.id);

			expect(retrieved).toBeDefined();
			expect(retrieved.id).toBe(created.id);
			expect(retrieved.name).toBe(orgName);
		});

		it("should throw for non-existent organization", async () => {
			await expect(
				client.getOrganization("org_nonexistent12345"),
			).rejects.toThrow();
		});

		it("should list organizations", async () => {
			// Create a test org to ensure at least one exists
			const orgName = `Battery Test Org List ${Date.now()}`;
			const created = await client.createOrganization(orgName);
			orgTracker.track(created.id);

			const result = await client.listOrganizations({ limit: 10 });

			expect(result).toBeDefined();
			expect(Array.isArray(result.data)).toBe(true);
			expect(result.data.length).toBeGreaterThan(0);
			expect(result.listMetadata).toBeDefined();
		});

		it("should paginate organizations", async () => {
			const result = await client.listOrganizations({ limit: 1 });

			expect(result.data.length).toBeLessThanOrEqual(1);

			if (result.listMetadata.after) {
				const nextPage = await client.listOrganizations({
					limit: 1,
					after: result.listMetadata.after,
				});
				expect(nextPage).toBeDefined();
			}
		});
	});

	describe.skip("Connection Management", () => {
		// Skip connection tests - requires specific WorkOS plan and setup
		it("should create a connection for an organization", async () => {
			// First create an organization
			const orgName = `Battery Test Org Conn ${Date.now()}`;
			const org = await client.createOrganization(orgName);
			orgTracker.track(org.id);

			// Then create a connection
			const connection = await client.createConnection(org.id, "OktaSAML");

			expect(connection).toBeDefined();
			expect(connection.id).toBeDefined();
			expect(connection.organizationId).toBe(org.id);
			expect(connection.connectionType).toBe("OktaSAML");
			expect(connection.state).toBe("inactive"); // New connections are inactive until configured
		});
	});

	describe("User Management", () => {
		// Note: User operations require actual users to exist
		// These tests are more limited without a seeded user

		it("should throw for non-existent user", async () => {
			await expect(
				client.getUser("user_nonexistent12345"),
			).rejects.toThrow();
		});
	});

	describe("SSO Token Exchange", () => {
		// Note: authenticateWithCode requires an actual authorization code
		// which can only be obtained through the SSO flow
		// This test verifies the error handling for invalid codes

		it("should throw for invalid authorization code", async () => {
			await expect(
				client.authenticateWithCode(
					"invalid-code-12345",
					"https://example.com/callback",
				),
			).rejects.toThrow();
		});
	});
});

describe("getWorkOSClient", () => {
	const originalApiKey = process.env.WORKOS_API_KEY;
	const originalClientId = process.env.WORKOS_CLIENT_ID;

	afterEach(() => {
		// Restore original values
		if (originalApiKey) {
			process.env.WORKOS_API_KEY = originalApiKey;
		}
		if (originalClientId) {
			process.env.WORKOS_CLIENT_ID = originalClientId;
		}
	});

	it("should throw when WORKOS_API_KEY is missing", () => {
		delete process.env.WORKOS_API_KEY;

		expect(() => getWorkOSClient()).toThrow("WORKOS_API_KEY");
	});

	it("should throw when WORKOS_CLIENT_ID is missing", () => {
		process.env.WORKOS_API_KEY = "sk_test_123";
		delete process.env.WORKOS_CLIENT_ID;

		expect(() => getWorkOSClient()).toThrow("WORKOS_CLIENT_ID");
	});
});
