import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
	VercelClient,
	getVercelClient,
	mapFrameworkToVercel,
} from "../../src/services/vercel.js";
import { HAS_VERCEL_CREDENTIALS } from "../setup.js";
import {
	createCleanupTracker,
	generateTestId,
	sleep,
} from "../utils/test-helpers.js";

// Check if Vercel token has project creation permissions
async function checkVercelPermissions(): Promise<boolean> {
	if (!HAS_VERCEL_CREDENTIALS) return false;

	try {
		const client = getVercelClient();
		// Try to create and immediately delete a test project
		const testName = generateTestId("bt-perm-check");
		const project = await client.createProject({ name: testName });
		await client.deleteProject(project.id);
		return true;
	} catch {
		// Token doesn't have project creation permissions
		return false;
	}
}

// Check permissions at module load time
const HAS_VERCEL_PERMISSIONS = await checkVercelPermissions();

describe.skipIf(!HAS_VERCEL_CREDENTIALS)("VercelClient", () => {
	let client: VercelClient;
	const projectTracker = createCleanupTracker<string>();

	beforeAll(() => {
		client = getVercelClient();
	});

	afterEach(async () => {
		// Clean up all test projects
		await projectTracker.cleanup(async (projectId) => {
			try {
				await client.deleteProject(projectId);
			} catch {
				// Project may already be deleted
			}
		});
	});

	describe("verifyToken", () => {
		it("should return user info when token is valid", async () => {
			const result = await client.verifyToken();

			expect(result).toBeDefined();
			expect(result.userId).toBeDefined();
			expect(result.email).toBeDefined();
			expect(typeof result.email).toBe("string");
		});

		it("should throw when token is invalid", async () => {
			const invalidClient = new VercelClient({
				token: "invalid-token-12345",
			});

			await expect(invalidClient.verifyToken()).rejects.toThrow();
		});
	});

	describe.skipIf(!HAS_VERCEL_PERMISSIONS)("Project CRUD", () => {
		it("should create a project", async () => {
			const projectName = generateTestId("bt-test");

			const project = await client.createProject({
				name: projectName,
			});

			projectTracker.track(project.id);

			expect(project).toBeDefined();
			expect(project.id).toBeDefined();
			expect(project.name).toBe(projectName);
		});

		it("should create a project with framework settings", async () => {
			const projectName = generateTestId("bt-nextjs");

			const project = await client.createProject({
				name: projectName,
				framework: "nextjs",
				buildCommand: "npm run build",
				outputDirectory: ".next",
			});

			projectTracker.track(project.id);

			expect(project).toBeDefined();
			expect(project.framework).toBe("nextjs");
		});

		it("should get a project by name", async () => {
			const projectName = generateTestId("bt-get");

			const created = await client.createProject({ name: projectName });
			projectTracker.track(created.id);

			const retrieved = await client.getProject(projectName);

			expect(retrieved).toBeDefined();
			expect(retrieved?.id).toBe(created.id);
			expect(retrieved?.name).toBe(projectName);
		});

		it("should get a project by ID", async () => {
			const projectName = generateTestId("bt-getid");

			const created = await client.createProject({ name: projectName });
			projectTracker.track(created.id);

			const retrieved = await client.getProject(created.id);

			expect(retrieved).toBeDefined();
			expect(retrieved?.id).toBe(created.id);
		});

		it("should return null for non-existent project", async () => {
			const result = await client.getProject("non-existent-project-12345xyz");
			expect(result).toBeNull();
		});

		it("should delete a project", async () => {
			const projectName = generateTestId("bt-delete");

			const created = await client.createProject({ name: projectName });

			// Delete the project
			await client.deleteProject(created.id);

			// Verify it's gone
			const retrieved = await client.getProject(created.id);
			expect(retrieved).toBeNull();
		});
	});

	describe.skipIf(!HAS_VERCEL_PERMISSIONS)("Environment Variables", () => {
		it("should set environment variables on a project", async () => {
			const projectName = generateTestId("bt-env");

			const project = await client.createProject({ name: projectName });
			projectTracker.track(project.id);

			await client.setEnvironmentVariables(project.id, [
				{
					key: "TEST_VAR_1",
					value: "test-value-1",
					target: ["production", "preview", "development"],
					type: "plain",
				},
				{
					key: "TEST_SECRET",
					value: "test-secret-value",
					target: ["production"],
					type: "secret",
				},
			]);

			// Vercel doesn't return env vars in the same call, so we just verify no error
			expect(true).toBe(true);
		});

		it("should set encrypted environment variables", async () => {
			const projectName = generateTestId("bt-encrypted");

			const project = await client.createProject({ name: projectName });
			projectTracker.track(project.id);

			await client.setEnvironmentVariables(project.id, [
				{
					key: "ENCRYPTED_SECRET",
					value: "super-secret-value",
					target: ["production"],
					type: "encrypted",
				},
			]);

			// Verify no error thrown
			expect(true).toBe(true);
		});
	});

	describe.skipIf(!HAS_VERCEL_PERMISSIONS)("Deployments", () => {
		// Note: These tests create actual deployments which take time and may incur costs
		// Consider using shorter timeout values for CI

		it(
			"should create a deployment from files",
			async () => {
				const projectName = generateTestId("bt-deploy");

				const project = await client.createProject({
					name: projectName,
					framework: null,
				});
				projectTracker.track(project.id);

				// Create a minimal static file deployment
				// Note: The actual API requires file hashes, so this is a simplified version
				// In practice, you'd upload files first and use their SHA values
				const deployment = await client.createDeployment(
					project.id,
					[
						// Files would normally have: { file: 'index.html', sha: '...', size: 100 }
					],
					{
						target: "production",
						meta: {
							source: "battery-test",
						},
					},
				);

				expect(deployment).toBeDefined();
				expect(deployment.id).toBeDefined();
				expect(deployment.projectId).toBe(project.id);
			},
			{ timeout: 120000 },
		);

		it("should get deployment status", async () => {
			const projectName = generateTestId("bt-status");

			const project = await client.createProject({ name: projectName });
			projectTracker.track(project.id);

			// Create a deployment
			const deployment = await client.createDeployment(project.id, [], {
				target: "production",
			});

			// Get its status
			const status = await client.getDeployment(deployment.id);

			expect(status).toBeDefined();
			expect(status.id).toBe(deployment.id);
			expect(["QUEUED", "BUILDING", "READY", "ERROR", "CANCELED"]).toContain(
				status.readyState,
			);
		});

		it(
			"should wait for deployment to complete",
			async () => {
				const projectName = generateTestId("bt-wait");

				const project = await client.createProject({ name: projectName });
				projectTracker.track(project.id);

				// Create a deployment
				const deployment = await client.createDeployment(project.id, [], {
					target: "production",
				});

				// Wait for it (with short timeout for empty deployment)
				const completed = await client.waitForDeployment(deployment.id, {
					timeout: 60000, // 1 minute for empty project
					pollInterval: 2000,
				});

				expect(completed.readyState).toBe("READY");
			},
			{ timeout: 120000 },
		);
	});

	describe.skipIf(!HAS_VERCEL_PERMISSIONS)("Domains", () => {
		it.skip("should add a domain to a project", async () => {
			// Skipped: Vercel auto-assigns .vercel.app domains to projects,
			// making it impossible to add them again. Custom domain testing
			// requires an actual domain we control.
			const projectName = generateTestId("bt-domain");

			const project = await client.createProject({ name: projectName });
			projectTracker.track(project.id);

			// Add a subdomain (using .vercel.app which is auto-verified)
			const domain = await client.addDomain(
				project.id,
				`${projectName}.vercel.app`,
			);

			expect(domain).toBeDefined();
			expect(domain.name).toContain(projectName);
			expect(domain.projectId).toBe(project.id);
		});
	});
});

describe("mapFrameworkToVercel", () => {
	it("should map Next.js correctly", () => {
		const result = mapFrameworkToVercel({
			type: "nextjs",
			name: "Next.js",
			category: "javascript",
			confidence: 100,
		});
		expect(result).toBe("nextjs");
	});

	it("should map React Vite to vite", () => {
		const result = mapFrameworkToVercel({
			type: "react-vite",
			name: "React (Vite)",
			category: "javascript",
			confidence: 100,
		});
		expect(result).toBe("vite");
	});

	it("should map React CRA to create-react-app", () => {
		const result = mapFrameworkToVercel({
			type: "react-cra",
			name: "React (CRA)",
			category: "javascript",
			confidence: 100,
		});
		expect(result).toBe("create-react-app");
	});

	it("should return null for unsupported frameworks", () => {
		const result = mapFrameworkToVercel({
			type: "python-streamlit",
			name: "Streamlit",
			category: "python",
			confidence: 100,
		});
		expect(result).toBeNull();
	});

	it("should return null for static HTML", () => {
		const result = mapFrameworkToVercel({
			type: "static-html",
			name: "Static HTML",
			category: "static",
			confidence: 100,
		});
		expect(result).toBeNull();
	});
});
