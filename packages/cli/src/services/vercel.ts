import type { FrameworkInfo } from "../types.js";
import { NetworkError } from "../utils/errors.js";

const VERCEL_API_BASE = "https://api.vercel.com";

export interface VercelConfig {
	token: string;
	teamId?: string;
}

export interface VercelProject {
	id: string;
	name: string;
	accountId: string;
	framework: string | null;
	createdAt: number;
	updatedAt: number;
}

export interface VercelDeployment {
	id: string;
	url: string;
	state:
		| "BUILDING"
		| "ERROR"
		| "INITIALIZING"
		| "QUEUED"
		| "READY"
		| "CANCELED";
	readyState:
		| "BUILDING"
		| "ERROR"
		| "INITIALIZING"
		| "QUEUED"
		| "READY"
		| "CANCELED";
	createdAt: number;
	buildingAt?: number;
	ready?: number;
	aliasAssigned?: boolean;
	aliasError?: { code: string; message: string } | null;
	projectId: string;
	meta?: Record<string, string>;
}

export interface VercelDomain {
	name: string;
	apexName: string;
	projectId: string;
	verified: boolean;
	createdAt: number;
}

export interface UpdateProjectOptions {
	ssoProtection?: {
		deploymentType: "all" | "prod_deployment_urls_and_all_previews" | "preview";
	} | null;
	passwordProtection?: {
		deploymentType: "all" | "prod_deployment_urls_and_all_previews" | "preview";
	} | null;
}

export interface CreateProjectOptions {
	name: string;
	framework?: string;
	buildCommand?: string;
	outputDirectory?: string;
	installCommand?: string;
	rootDirectory?: string;
	environmentVariables?: Array<{
		key: string;
		value: string;
		target: Array<"production" | "preview" | "development">;
		type?: "plain" | "secret" | "encrypted";
	}>;
}

export interface CreateDeploymentOptions {
	projectId: string;
	files: Array<{ file: string; data: string | Buffer }>;
	target?: "production" | "staging";
	meta?: Record<string, string>;
}

/**
 * Vercel API client for programmatic deployments
 */
export class VercelClient {
	private token: string;
	private teamId?: string;

	constructor(config: VercelConfig) {
		this.token = config.token;
		this.teamId = config.teamId;
	}

	private async request<T>(
		method: string,
		path: string,
		body?: unknown,
	): Promise<T> {
		const url = new URL(path, VERCEL_API_BASE);
		if (this.teamId) {
			url.searchParams.set("teamId", this.teamId);
		}

		const response = await fetch(url.toString(), {
			method,
			headers: {
				Authorization: `Bearer ${this.token}`,
				"Content-Type": "application/json",
			},
			body: body ? JSON.stringify(body) : undefined,
		});

		if (!response.ok) {
			const error = await response.json().catch(() => ({}));
			throw new NetworkError(
				`Vercel API error: ${(error as { error?: { message?: string } }).error?.message || response.statusText}`,
			);
		}

		// Handle empty responses (e.g., 204 No Content from DELETE)
		const text = await response.text();
		if (!text) {
			return {} as T;
		}

		return JSON.parse(text) as T;
	}

	/**
	 * Create a new Vercel project
	 */
	async createProject(options: CreateProjectOptions): Promise<VercelProject> {
		return this.request<VercelProject>("POST", "/v10/projects", {
			name: options.name,
			framework: options.framework,
			buildCommand: options.buildCommand,
			outputDirectory: options.outputDirectory,
			installCommand: options.installCommand,
			rootDirectory: options.rootDirectory,
			environmentVariables: options.environmentVariables,
		});
	}

	/**
	 * Get a project by name or ID
	 */
	async getProject(nameOrId: string): Promise<VercelProject | null> {
		try {
			return await this.request<VercelProject>(
				"GET",
				`/v9/projects/${encodeURIComponent(nameOrId)}`,
			);
		} catch (error) {
			if (
				error instanceof NetworkError &&
				(error.message.includes("404") ||
					error.message.includes("not found") ||
					error.message.includes("Not Found"))
			) {
				return null;
			}
			throw error;
		}
	}

	/**
	 * Delete a project
	 */
	async deleteProject(nameOrId: string): Promise<void> {
		await this.request<void>(
			"DELETE",
			`/v9/projects/${encodeURIComponent(nameOrId)}`,
		);
	}

	/**
	 * Set environment variables for a project
	 */
	async setEnvironmentVariables(
		projectId: string,
		variables: Array<{
			key: string;
			value: string;
			target: Array<"production" | "preview" | "development">;
			type?: "plain" | "secret" | "encrypted";
		}>,
	): Promise<void> {
		await this.request<unknown>(
			"POST",
			`/v10/projects/${encodeURIComponent(projectId)}/env`,
			variables,
		);
	}

	/**
	 * Create a deployment from a Git repository
	 */
	async createDeploymentFromGit(
		projectId: string,
		gitUrl: string,
		ref = "main",
	): Promise<VercelDeployment> {
		return this.request<VercelDeployment>("POST", "/v13/deployments", {
			name: projectId,
			gitSource: {
				type: "github",
				repoId: gitUrl,
				ref,
			},
			target: "production",
		});
	}

	/**
	 * Create a deployment by uploading files directly
	 * Note: For large projects, use createDeploymentFromGit instead
	 */
	async createDeployment(
		projectId: string,
		files: Array<{ file: string; sha: string; size: number }>,
		options?: {
			target?: "production" | "staging";
			meta?: Record<string, string>;
		},
	): Promise<VercelDeployment> {
		return this.request<VercelDeployment>("POST", "/v13/deployments", {
			name: projectId,
			files,
			projectSettings: {
				framework: null,
			},
			target: options?.target || "production",
			meta: options?.meta,
		});
	}

	/**
	 * Get deployment status
	 */
	async getDeployment(deploymentId: string): Promise<VercelDeployment> {
		return this.request<VercelDeployment>(
			"GET",
			`/v13/deployments/${encodeURIComponent(deploymentId)}`,
		);
	}

	/**
	 * Wait for a deployment to be ready
	 */
	async waitForDeployment(
		deploymentId: string,
		options?: { timeout?: number; pollInterval?: number },
	): Promise<VercelDeployment> {
		const timeout = options?.timeout ?? 300000; // 5 minutes default
		const pollInterval = options?.pollInterval ?? 3000; // 3 seconds default
		const startTime = Date.now();

		while (Date.now() - startTime < timeout) {
			const deployment = await this.getDeployment(deploymentId);

			if (deployment.readyState === "READY") {
				return deployment;
			}

			if (
				deployment.readyState === "ERROR" ||
				deployment.readyState === "CANCELED"
			) {
				throw new NetworkError(
					`Deployment failed with state: ${deployment.readyState}`,
				);
			}

			await new Promise((resolve) => setTimeout(resolve, pollInterval));
		}

		throw new NetworkError("Deployment timed out");
	}

	/**
	 * Add a custom domain to a project
	 */
	async addDomain(projectId: string, domain: string): Promise<VercelDomain> {
		return this.request<VercelDomain>(
			"POST",
			`/v10/projects/${encodeURIComponent(projectId)}/domains`,
			{ name: domain },
		);
	}

	/**
	 * Update project settings
	 */
	async updateProject(
		projectId: string,
		options: UpdateProjectOptions,
	): Promise<VercelProject> {
		return this.request<VercelProject>(
			"PATCH",
			`/v9/projects/${encodeURIComponent(projectId)}`,
			options,
		);
	}

	/**
	 * Enable deployment protection on a project
	 * This restricts access to deployments, requiring authentication
	 */
	async enableDeploymentProtection(
		projectId: string,
		type: "sso" | "password" = "password",
	): Promise<VercelProject> {
		if (type === "sso") {
			return this.updateProject(projectId, {
				ssoProtection: { deploymentType: "all" },
			});
		}
		return this.updateProject(projectId, {
			passwordProtection: { deploymentType: "all" },
		});
	}

	/**
	 * Disable deployment protection on a project
	 */
	async disableDeploymentProtection(projectId: string): Promise<VercelProject> {
		return this.updateProject(projectId, {
			ssoProtection: null,
			passwordProtection: null,
		});
	}

	/**
	 * Set the automation bypass secret for a project
	 * This allows programmatic access to bypass deployment protection
	 */
	async setProtectionBypass(projectId: string, secret: string): Promise<void> {
		await this.setEnvironmentVariables(projectId, [
			{
				key: "VERCEL_AUTOMATION_BYPASS_SECRET",
				value: secret,
				target: ["production", "preview", "development"],
				type: "encrypted",
			},
		]);
	}

	/**
	 * Verify the current token is valid
	 */
	async verifyToken(): Promise<{ userId: string; email: string }> {
		const response = await this.request<{
			user: { id: string; email: string };
		}>("GET", "/v2/user");
		return { userId: response.user.id, email: response.user.email };
	}
}

/**
 * Map Battery framework types to Vercel framework identifiers
 */
export function mapFrameworkToVercel(framework: FrameworkInfo): string | null {
	const mapping: Record<string, string> = {
		nextjs: "nextjs",
		"react-vite": "vite",
		"react-cra": "create-react-app",
		vue: "vue",
		svelte: "svelte",
		sveltekit: "sveltekit",
		"python-streamlit": null as unknown as string, // Vercel doesn't natively support Streamlit
		"python-flask": null as unknown as string,
		"python-fastapi": null as unknown as string,
		"static-html": null as unknown as string,
	};
	return mapping[framework.type] ?? null;
}

/**
 * Get Vercel client from environment or throw
 */
export function getVercelClient(): VercelClient {
	const token = process.env.VERCEL_TOKEN;
	if (!token) {
		throw new NetworkError(
			"VERCEL_TOKEN environment variable is required for deployment",
		);
	}

	return new VercelClient({
		token,
		teamId: process.env.VERCEL_TEAM_ID,
	});
}
