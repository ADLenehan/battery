import { NetworkError } from "../utils/errors.js";

// Transform snake_case to camelCase
function snakeToCamel(str: string): string {
	return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

function transformKeys<T>(obj: Record<string, unknown>): T {
	const result: Record<string, unknown> = {};
	for (const [key, value] of Object.entries(obj)) {
		result[snakeToCamel(key)] = value;
	}
	return result as T;
}

export interface SupabaseConfig {
	url: string;
	serviceKey: string;
}

export interface VaultSecret {
	id: string;
	name: string;
	description?: string;
	secret: string;
	createdAt: string;
	updatedAt: string;
}

export type ProjectStatus = "pending" | "building" | "deployed" | "failed";

export interface Project {
	id: string;
	name: string;
	slug: string;
	organizationId: string;
	vercelProjectId?: string;
	vercelDeploymentId?: string;
	vercelDeploymentUrl?: string;
	frameworkType?: string;
	status: ProjectStatus;
	gatewayEnabled?: boolean;
	gatewayUrl?: string;
	vercelBypassSecretId?: string;
	publicAccess?: boolean;
	createdAt: string;
	updatedAt: string;
}

export interface GatewayConfig {
	enabled: boolean;
	gatewayUrl?: string;
	publicAccess: boolean;
}

export interface ProjectCredential {
	id: string;
	projectId: string;
	key: string;
	encryptedValue: string;
	source: string;
	createdAt: string;
}

/**
 * Supabase client for Battery backend operations
 */
export class SupabaseClient {
	private url: string;
	private serviceKey: string;

	constructor(config: SupabaseConfig) {
		this.url = config.url;
		this.serviceKey = config.serviceKey;
	}

	private async request<T>(
		method: string,
		path: string,
		body?: unknown,
		options?: { headers?: Record<string, string> },
	): Promise<T> {
		const url = new URL(path, this.url);

		const response = await fetch(url.toString(), {
			method,
			headers: {
				apikey: this.serviceKey,
				Authorization: `Bearer ${this.serviceKey}`,
				"Content-Type": "application/json",
				Prefer: "return=representation",
				...options?.headers,
			},
			body: body ? JSON.stringify(body) : undefined,
		});

		if (!response.ok) {
			const error = await response.json().catch(() => ({}));
			throw new NetworkError(
				`Supabase API error: ${(error as { message?: string }).message || response.statusText}`,
			);
		}

		// Handle empty responses
		const text = await response.text();
		if (!text) {
			return {} as T;
		}

		return JSON.parse(text) as T;
	}

	// ============ Projects ============

	/**
	 * Create a new project
	 */
	async createProject(data: {
		name: string;
		slug: string;
		organizationId: string;
	}): Promise<Project> {
		const result = await this.request<Record<string, unknown>[]>(
			"POST",
			"/rest/v1/projects",
			{
				name: data.name,
				slug: data.slug,
				organization_id: data.organizationId,
			},
		);
		const row = Array.isArray(result) ? result[0] : result;
		return transformKeys<Project>(row);
	}

	/**
	 * Get a project by ID
	 */
	async getProject(projectId: string): Promise<Project | null> {
		try {
			const result = await this.request<Record<string, unknown>[]>(
				"GET",
				`/rest/v1/projects?id=eq.${encodeURIComponent(projectId)}&limit=1`,
			);
			if (!result[0]) return null;
			return transformKeys<Project>(result[0]);
		} catch {
			return null;
		}
	}

	/**
	 * Get a project by slug
	 */
	async getProjectBySlug(slug: string): Promise<Project | null> {
		try {
			const result = await this.request<Record<string, unknown>[]>(
				"GET",
				`/rest/v1/projects?slug=eq.${encodeURIComponent(slug)}&limit=1`,
			);
			if (!result[0]) return null;
			return transformKeys<Project>(result[0]);
		} catch {
			return null;
		}
	}

	/**
	 * Update a project
	 */
	async updateProject(
		projectId: string,
		data: Partial<{
			vercelProjectId: string;
			vercelDeploymentId: string;
			vercelDeploymentUrl: string;
			gatewayEnabled: boolean;
			gatewayUrl: string;
			publicAccess: boolean;
		}>,
	): Promise<Project> {
		const updateData: Record<string, unknown> = {
			updated_at: new Date().toISOString(),
		};

		if (data.vercelProjectId !== undefined) {
			updateData.vercel_project_id = data.vercelProjectId;
		}
		if (data.vercelDeploymentId !== undefined) {
			updateData.vercel_deployment_id = data.vercelDeploymentId;
		}
		if (data.vercelDeploymentUrl !== undefined) {
			updateData.vercel_deployment_url = data.vercelDeploymentUrl;
		}
		if (data.gatewayEnabled !== undefined) {
			updateData.gateway_enabled = data.gatewayEnabled;
		}
		if (data.gatewayUrl !== undefined) {
			updateData.gateway_url = data.gatewayUrl;
		}
		if (data.publicAccess !== undefined) {
			updateData.public_access = data.publicAccess;
		}

		const result = await this.request<Record<string, unknown>[]>(
			"PATCH",
			`/rest/v1/projects?id=eq.${encodeURIComponent(projectId)}`,
			updateData,
		);
		const row = Array.isArray(result) ? result[0] : result;
		return transformKeys<Project>(row);
	}

	/**
	 * List projects for an organization
	 */
	async listProjects(organizationId: string): Promise<Project[]> {
		const result = await this.request<Record<string, unknown>[]>(
			"GET",
			`/rest/v1/projects?organization_id=eq.${encodeURIComponent(organizationId)}&order=created_at.desc`,
		);
		return result.map((row) => transformKeys<Project>(row));
	}

	// ============ Credential Vault ============

	/**
	 * Store a credential in the vault (encrypted via pgsodium)
	 */
	async storeCredential(data: {
		projectId: string;
		key: string;
		value: string;
		source: string;
		severity?: string;
	}): Promise<ProjectCredential> {
		// Call the store_credential RPC which encrypts and stores
		const credentialId = await this.request<string>(
			"POST",
			"/rest/v1/rpc/store_credential",
			{
				p_project_id: data.projectId,
				p_key: data.key,
				p_value: data.value,
				p_source: data.source,
				p_severity: data.severity || "medium",
			},
		);

		// Fetch and return the created credential
		const result = await this.request<Record<string, unknown>[]>(
			"GET",
			`/rest/v1/project_credentials?id=eq.${encodeURIComponent(credentialId)}&limit=1`,
		);
		return transformKeys<ProjectCredential>(result[0]);
	}

	/**
	 * Store multiple credentials at once (encrypted via pgsodium)
	 */
	async storeCredentials(
		projectId: string,
		credentials: Array<{
			key: string;
			value: string;
			source: string;
			severity?: string;
		}>,
	): Promise<ProjectCredential[]> {
		// Call the bulk store RPC which encrypts each credential
		const credentialsJson = credentials.map((cred) => ({
			project_id: projectId,
			key: cred.key,
			value: cred.value,
			source: cred.source,
			severity: cred.severity || "medium",
		}));

		const credentialIds = await this.request<string[]>(
			"POST",
			"/rest/v1/rpc/store_credentials_bulk",
			{ credentials: credentialsJson },
		);

		// Fetch and return the created credentials
		if (!credentialIds.length) {
			return [];
		}

		const idsParam = credentialIds.map((id) => `"${id}"`).join(",");
		const result = await this.request<Record<string, unknown>[]>(
			"GET",
			`/rest/v1/project_credentials?id=in.(${idsParam})`,
		);
		return result.map((row) => transformKeys<ProjectCredential>(row));
	}

	/**
	 * Get credentials for a project (keys only, values are decrypted on demand)
	 */
	async listCredentialKeys(
		projectId: string,
	): Promise<Array<{ id: string; key: string; source: string }>> {
		return this.request<Array<{ id: string; key: string; source: string }>>(
			"GET",
			`/rest/v1/project_credentials?project_id=eq.${encodeURIComponent(projectId)}&select=id,key,source`,
		);
	}

	/**
	 * Get decrypted credential value (requires elevated permissions)
	 */
	async getCredentialValue(credentialId: string): Promise<string> {
		// This calls a Supabase Edge Function that handles decryption
		const result = await this.request<{ value: string }>(
			"POST",
			"/functions/v1/decrypt-credential",
			{ credentialId },
		);
		return result.value;
	}

	/**
	 * Delete a credential
	 */
	async deleteCredential(credentialId: string): Promise<void> {
		await this.request<void>(
			"DELETE",
			`/rest/v1/project_credentials?id=eq.${encodeURIComponent(credentialId)}`,
		);
	}

	/**
	 * Get all credentials for deployment (decrypted)
	 * Returns key-value pairs for setting as environment variables
	 */
	async getProjectCredentialsForDeployment(
		projectId: string,
	): Promise<Record<string, string>> {
		// This calls a Supabase Edge Function that handles bulk decryption
		const result = await this.request<{ credentials: Record<string, string> }>(
			"POST",
			"/functions/v1/get-deployment-credentials",
			{ projectId },
		);
		return result.credentials;
	}

	// ============ Auth Gateway ============

	/**
	 * Store a bypass secret in the vault for a project
	 * This secret is used to bypass Vercel deployment protection
	 */
	async storeBypassSecret(projectId: string, secret: string): Promise<string> {
		const secretId = await this.request<string>(
			"POST",
			"/rest/v1/rpc/store_bypass_secret",
			{
				p_project_id: projectId,
				p_secret: secret,
			},
		);
		return secretId;
	}

	/**
	 * Get the bypass secret for a project (decrypted)
	 */
	async getBypassSecret(projectId: string): Promise<string | null> {
		const result = await this.request<string | null>(
			"POST",
			"/rest/v1/rpc/get_bypass_secret",
			{
				p_project_id: projectId,
			},
		);
		return result;
	}

	/**
	 * Update gateway configuration for a project
	 */
	async updateGatewayConfig(
		projectId: string,
		config: GatewayConfig,
	): Promise<Project> {
		return this.updateProject(projectId, {
			gatewayEnabled: config.enabled,
			gatewayUrl: config.gatewayUrl,
			publicAccess: config.publicAccess,
		});
	}

	/**
	 * Check if a user has access to a project via organization membership
	 */
	async userHasProjectAccess(
		userId: string,
		projectId: string,
	): Promise<boolean> {
		const result = await this.request<boolean>(
			"POST",
			"/rest/v1/rpc/user_has_project_access",
			{
				p_user_id: userId,
				p_project_id: projectId,
			},
		);
		return result;
	}

	// ============ Utility ============

	/**
	 * Verify the connection is valid
	 */
	async verifyConnection(): Promise<boolean> {
		try {
			await this.request<unknown>("GET", "/rest/v1/");
			return true;
		} catch {
			return false;
		}
	}
}

/**
 * Get Supabase client from environment or throw
 */
export function getSupabaseClient(): SupabaseClient {
	const url = process.env.SUPABASE_URL;
	// Support both new (SUPABASE_SECRET_KEY) and legacy (SUPABASE_SERVICE_KEY) env var names
	const serviceKey =
		process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_KEY;

	if (!url) {
		throw new NetworkError("SUPABASE_URL environment variable is required");
	}
	if (!serviceKey) {
		throw new NetworkError(
			"SUPABASE_SECRET_KEY environment variable is required",
		);
	}

	return new SupabaseClient({ url, serviceKey });
}
