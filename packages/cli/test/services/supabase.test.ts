import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
	type Project,
	SupabaseClient,
	getSupabaseClient,
} from "../../src/services/supabase.js";
import { HAS_SUPABASE_CREDENTIALS } from "../setup.js";
import {
	createCleanupTracker,
	generateTestProjectName,
	generateTestSlug,
} from "../utils/test-helpers.js";

// Check if Supabase schema is set up (projects table exists)
// This is checked before tests run
async function checkSupabaseSchema(): Promise<boolean> {
	if (!HAS_SUPABASE_CREDENTIALS) return false;

	try {
		const client = getSupabaseClient();
		// Try to list projects - will fail if table doesn't exist
		await client.listProjects("test-check");
		return true;
	} catch {
		return false;
	}
}

// Determine if schema tests should run
const HAS_SUPABASE_SCHEMA = await checkSupabaseSchema();

describe.skipIf(!HAS_SUPABASE_CREDENTIALS)("SupabaseClient", () => {
	let client: SupabaseClient;
	const projectTracker = createCleanupTracker<string>();
	const credentialTracker = createCleanupTracker<string>();

	// Test organization ID - using a fixed value for testing
	// In a real scenario, this would come from the authenticated user
	const TEST_ORG_ID = "test-org-" + Date.now();

	beforeAll(async () => {
		client = getSupabaseClient();
	});

	afterEach(async () => {
		// Clean up credentials first (they reference projects)
		await credentialTracker.cleanup(async (credId) => {
			await client.deleteCredential(credId).catch(() => {});
		});

		// Then clean up projects
		// Note: Supabase doesn't have a direct delete project method in our client
		// In production, you'd use an admin API or RPC function
		projectTracker.clear();
	});

	describe("verifyConnection", () => {
		it("should return true when credentials are valid", async () => {
			const result = await client.verifyConnection();
			expect(result).toBe(true);
		});

		it("should return false when credentials are invalid", async () => {
			const invalidClient = new SupabaseClient({
				url: process.env.SUPABASE_URL!,
				serviceKey: "invalid-key",
			});
			const result = await invalidClient.verifyConnection();
			expect(result).toBe(false);
		});
	});

	describe.skipIf(!HAS_SUPABASE_SCHEMA)("Project CRUD", () => {
		it("should create a project with unique slug", async () => {
			const slug = generateTestSlug();
			const name = generateTestProjectName();

			const project = await client.createProject({
				name,
				slug,
				organizationId: TEST_ORG_ID,
			});

			projectTracker.track(project.id);

			expect(project).toBeDefined();
			expect(project.id).toBeDefined();
			expect(project.name).toBe(name);
			expect(project.slug).toBe(slug);
			expect(project.organizationId).toBe(TEST_ORG_ID);
		});

		it("should retrieve a project by ID", async () => {
			const slug = generateTestSlug();
			const created = await client.createProject({
				name: generateTestProjectName(),
				slug,
				organizationId: TEST_ORG_ID,
			});
			projectTracker.track(created.id);

			const retrieved = await client.getProject(created.id);

			expect(retrieved).toBeDefined();
			expect(retrieved?.id).toBe(created.id);
			expect(retrieved?.slug).toBe(slug);
		});

		it("should retrieve a project by slug", async () => {
			const slug = generateTestSlug();
			const created = await client.createProject({
				name: generateTestProjectName(),
				slug,
				organizationId: TEST_ORG_ID,
			});
			projectTracker.track(created.id);

			const retrieved = await client.getProjectBySlug(slug);

			expect(retrieved).toBeDefined();
			expect(retrieved?.id).toBe(created.id);
			expect(retrieved?.slug).toBe(slug);
		});

		it("should update a project", async () => {
			const created = await client.createProject({
				name: generateTestProjectName(),
				slug: generateTestSlug(),
				organizationId: TEST_ORG_ID,
			});
			projectTracker.track(created.id);

			const updated = await client.updateProject(created.id, {
				vercelProjectId: "prj_test123",
				vercelDeploymentUrl: "https://test.vercel.app",
			});

			expect(updated.vercelProjectId).toBe("prj_test123");
			expect(updated.vercelDeploymentUrl).toBe("https://test.vercel.app");
		});

		it("should list projects for an organization", async () => {
			// Create a few test projects
			const project1 = await client.createProject({
				name: generateTestProjectName(),
				slug: generateTestSlug(),
				organizationId: TEST_ORG_ID,
			});
			projectTracker.track(project1.id);

			const project2 = await client.createProject({
				name: generateTestProjectName(),
				slug: generateTestSlug(),
				organizationId: TEST_ORG_ID,
			});
			projectTracker.track(project2.id);

			const projects = await client.listProjects(TEST_ORG_ID);

			expect(projects.length).toBeGreaterThanOrEqual(2);
			expect(projects.some((p) => p.id === project1.id)).toBe(true);
			expect(projects.some((p) => p.id === project2.id)).toBe(true);
		});
	});

	describe.skipIf(!HAS_SUPABASE_SCHEMA)("Credential Vault", () => {
		let testProjectId: string;

		beforeAll(async () => {
			// Create a project for credential tests
			const project = await client.createProject({
				name: generateTestProjectName(),
				slug: generateTestSlug(),
				organizationId: TEST_ORG_ID,
			});
			testProjectId = project.id;
			projectTracker.track(project.id);
		});

		it("should store a credential", async () => {
			const credential = await client.storeCredential({
				projectId: testProjectId,
				key: "TEST_API_KEY",
				value: "test-secret-value",
				source: ".env",
			});

			credentialTracker.track(credential.id);

			expect(credential).toBeDefined();
			expect(credential.id).toBeDefined();
			expect(credential.key).toBe("TEST_API_KEY");
		});

		it("should store multiple credentials", async () => {
			const credentials = await client.storeCredentials(testProjectId, [
				{ key: "API_KEY_1", value: "value1", source: ".env" },
				{ key: "API_KEY_2", value: "value2", source: ".env" },
			]);

			for (const cred of credentials) {
				credentialTracker.track(cred.id);
			}

			expect(credentials.length).toBe(2);
		});

		it("should list credential keys", async () => {
			// Store a credential first
			const credential = await client.storeCredential({
				projectId: testProjectId,
				key: "LIST_TEST_KEY",
				value: "test-value",
				source: ".env.local",
			});
			credentialTracker.track(credential.id);

			const keys = await client.listCredentialKeys(testProjectId);

			expect(keys.length).toBeGreaterThan(0);
			expect(keys.some((k) => k.key === "LIST_TEST_KEY")).toBe(true);
		});

		it("should delete a credential", async () => {
			const credential = await client.storeCredential({
				projectId: testProjectId,
				key: "DELETE_TEST_KEY",
				value: "delete-me",
				source: ".env",
			});

			await client.deleteCredential(credential.id);

			// Verify it's deleted by listing and checking
			const keys = await client.listCredentialKeys(testProjectId);
			expect(keys.some((k) => k.id === credential.id)).toBe(false);
		});
	});

	describe("Credential Decryption", () => {
		// These tests require the decrypt-credential edge function
		// Skip if not deployed
		it.skip("should decrypt credential value", async () => {
			// This requires edge functions to be deployed
		});

		it.skip("should get all credentials for deployment", async () => {
			// This requires edge functions to be deployed
		});
	});
});
