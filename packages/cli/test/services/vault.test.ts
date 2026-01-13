import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { getSupabaseClient } from "../../src/services/supabase.js";
import {
	deleteCredential,
	extractToVault,
	listCredentials,
} from "../../src/services/vault.js";
import { HAS_SUPABASE_CREDENTIALS } from "../setup.js";
import {
	createCleanupTracker,
	createMockCredentialFinding,
	generateTestProjectName,
	generateTestSlug,
} from "../utils/test-helpers.js";

// Check if Supabase schema is set up (projects table exists)
async function checkSupabaseSchema(): Promise<boolean> {
	if (!HAS_SUPABASE_CREDENTIALS) return false;

	try {
		const client = getSupabaseClient();
		await client.listProjects("test-check");
		return true;
	} catch {
		return false;
	}
}

const HAS_SUPABASE_SCHEMA = await checkSupabaseSchema();

describe.skipIf(!HAS_SUPABASE_SCHEMA)("Vault Service", () => {
	const projectTracker = createCleanupTracker<string>();
	const credentialTracker = createCleanupTracker<string>();

	// Test organization ID
	const TEST_ORG_ID = "test-org-vault-" + Date.now();

	let testProjectId: string;

	beforeAll(async () => {
		// Create a test project for vault operations
		const client = getSupabaseClient();
		const project = await client.createProject({
			name: generateTestProjectName(),
			slug: generateTestSlug(),
			organizationId: TEST_ORG_ID,
		});
		projectTracker.track(project.id);
		testProjectId = project.id;
	});

	afterEach(async () => {
		// Clean up credentials created during tests
		for (const credId of credentialTracker.getAll()) {
			try {
				await deleteCredential(credId);
			} catch {
				// Ignore errors - credential may already be deleted
			}
		}
		credentialTracker.clear();
	});

	describe("extractToVault", () => {
		it("should extract credentials from scan results to vault", async () => {
			const findings = [
				createMockCredentialFinding({
					key: "API_KEY_1",
					value: "test-api-key-value-1",
					source: "env-file",
					file: ".env",
					line: 1,
				}),
				createMockCredentialFinding({
					key: "DATABASE_URL",
					value: "postgres://user:pass@localhost/db",
					source: "env-file",
					file: ".env",
					line: 2,
				}),
			];

			await extractToVault(testProjectId, findings);

			// Verify credentials were stored
			const credentials = await listCredentials(testProjectId);

			expect(credentials.length).toBeGreaterThanOrEqual(2);
			expect(credentials.some((c) => c.key === "API_KEY_1")).toBe(true);
			expect(credentials.some((c) => c.key === "DATABASE_URL")).toBe(true);
		});

		it("should skip credentials without values", async () => {
			const findings = [
				createMockCredentialFinding({
					key: "HAS_VALUE",
					value: "real-value",
					source: "env-file",
					file: ".env",
					line: 1,
				}),
				createMockCredentialFinding({
					key: "NO_VALUE",
					value: undefined,
					source: "env-file",
					file: ".env",
					line: 2,
				}),
			];

			const countBefore = (await listCredentials(testProjectId)).length;

			await extractToVault(testProjectId, findings);

			const countAfter = (await listCredentials(testProjectId)).length;

			// Only one credential should have been added (the one with value)
			expect(countAfter - countBefore).toBe(1);
		});

		it("should handle empty findings array", async () => {
			const countBefore = (await listCredentials(testProjectId)).length;

			await extractToVault(testProjectId, []);

			const countAfter = (await listCredentials(testProjectId)).length;

			// No credentials should have been added
			expect(countAfter).toBe(countBefore);
		});
	});

	describe("listCredentials", () => {
		it("should list credentials for a project", async () => {
			// First add some credentials
			await extractToVault(testProjectId, [
				createMockCredentialFinding({
					key: "LIST_TEST_KEY_1",
					value: "value1",
					source: "env-file",
					file: ".env",
					line: 1,
				}),
			]);

			const credentials = await listCredentials(testProjectId);

			expect(Array.isArray(credentials)).toBe(true);
			expect(credentials.some((c) => c.key === "LIST_TEST_KEY_1")).toBe(true);
		});

		it("should return credential metadata without values", async () => {
			await extractToVault(testProjectId, [
				createMockCredentialFinding({
					key: "METADATA_TEST",
					value: "secret-value",
					source: "env-file",
					file: ".env",
					line: 1,
				}),
			]);

			const credentials = await listCredentials(testProjectId);
			const metadataTest = credentials.find((c) => c.key === "METADATA_TEST");

			expect(metadataTest).toBeDefined();
			expect(metadataTest!.id).toBeDefined();
			expect(metadataTest!.key).toBe("METADATA_TEST");
			expect(metadataTest!.source).toBeDefined();
			// Value should NOT be returned for security
			expect((metadataTest as Record<string, unknown>).value).toBeUndefined();
		});
	});

	describe("deleteCredential", () => {
		it("should delete a credential", async () => {
			// Add a credential
			await extractToVault(testProjectId, [
				createMockCredentialFinding({
					key: "DELETE_TEST",
					value: "to-be-deleted",
					source: "env-file",
					file: ".env",
					line: 1,
				}),
			]);

			const credentials = await listCredentials(testProjectId);
			const toDelete = credentials.find((c) => c.key === "DELETE_TEST");

			expect(toDelete).toBeDefined();

			// Delete it
			await deleteCredential(toDelete!.id);

			// Verify it's gone
			const afterDelete = await listCredentials(testProjectId);
			expect(afterDelete.some((c) => c.id === toDelete!.id)).toBe(false);
		});
	});

	describe("getCredentialValue", () => {
		// This requires edge functions to be deployed
		// Skip for now as it's infrastructure-dependent
		it.skip("should decrypt and return credential value", async () => {
			// Would test getCredentialValue here
		});
	});

	describe("getCredentialsForDeployment", () => {
		// This requires edge functions to be deployed
		// Skip for now as it's infrastructure-dependent
		it.skip("should return all credentials as key-value pairs", async () => {
			// Would test getCredentialsForDeployment here
		});
	});
});

describe.skipIf(!HAS_SUPABASE_CREDENTIALS)("Vault Service - No Schema", () => {
	// Tests that should work even without schema
	it.skip("extractToVault handles missing schema gracefully", async () => {
		// This would test error handling when schema doesn't exist
	});
});
