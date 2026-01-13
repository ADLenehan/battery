import { NetworkError } from "../utils/errors.js";

const WORKOS_API_BASE = "https://api.workos.com";

export interface WorkOSConfig {
	apiKey: string;
	clientId: string;
}

export interface Organization {
	id: string;
	name: string;
	allowProfilesOutsideOrganization: boolean;
	domains: Array<{ id: string; domain: string; state: string }>;
	createdAt: string;
	updatedAt: string;
}

export interface Connection {
	id: string;
	organizationId: string;
	name: string;
	connectionType: string;
	state: "active" | "inactive" | "validating";
	createdAt: string;
	updatedAt: string;
}

export interface User {
	id: string;
	email: string;
	firstName: string | null;
	lastName: string | null;
	emailVerified: boolean;
	profilePictureUrl: string | null;
	createdAt: string;
	updatedAt: string;
}

export interface Session {
	id: string;
	userId: string;
	organizationId: string | null;
	createdAt: string;
	expiresAt: string;
}

export interface AuthorizationUrlOptions {
	redirectUri: string;
	state?: string;
	provider?: string;
	connectionId?: string;
	organizationId?: string;
	domainHint?: string;
}

export interface AuthenticateResponse {
	user: User;
	organizationId: string | null;
	accessToken: string;
	refreshToken: string;
}

/**
 * WorkOS API client for SSO and user management
 */
export class WorkOSClient {
	private apiKey: string;
	private clientId: string;

	constructor(config: WorkOSConfig) {
		this.apiKey = config.apiKey;
		this.clientId = config.clientId;
	}

	private async request<T>(
		method: string,
		path: string,
		body?: unknown,
	): Promise<T> {
		const url = new URL(path, WORKOS_API_BASE);

		const response = await fetch(url.toString(), {
			method,
			headers: {
				Authorization: `Bearer ${this.apiKey}`,
				"Content-Type": "application/json",
			},
			body: body ? JSON.stringify(body) : undefined,
		});

		if (!response.ok) {
			const error = await response.json().catch(() => ({}));
			throw new NetworkError(
				`WorkOS API error: ${(error as { message?: string }).message || response.statusText}`,
			);
		}

		return response.json() as Promise<T>;
	}

	/**
	 * Generate an SSO authorization URL
	 */
	getAuthorizationUrl(options: AuthorizationUrlOptions): string {
		const url = new URL("/sso/authorize", WORKOS_API_BASE);
		url.searchParams.set("client_id", this.clientId);
		url.searchParams.set("redirect_uri", options.redirectUri);
		url.searchParams.set("response_type", "code");

		if (options.state) {
			url.searchParams.set("state", options.state);
		}
		if (options.provider) {
			url.searchParams.set("provider", options.provider);
		}
		if (options.connectionId) {
			url.searchParams.set("connection", options.connectionId);
		}
		if (options.organizationId) {
			url.searchParams.set("organization", options.organizationId);
		}
		if (options.domainHint) {
			url.searchParams.set("domain_hint", options.domainHint);
		}

		return url.toString();
	}

	/**
	 * Exchange an authorization code for user profile and tokens
	 */
	async authenticateWithCode(
		code: string,
		redirectUri: string,
	): Promise<AuthenticateResponse> {
		const response = await this.request<{
			profile: User;
			organization_id: string | null;
			access_token: string;
			refresh_token: string;
		}>("POST", "/sso/token", {
			client_id: this.clientId,
			client_secret: this.apiKey,
			grant_type: "authorization_code",
			code,
			redirect_uri: redirectUri,
		});

		return {
			user: response.profile,
			organizationId: response.organization_id,
			accessToken: response.access_token,
			refreshToken: response.refresh_token,
		};
	}

	/**
	 * Create an organization
	 */
	async createOrganization(
		name: string,
		options?: { allowProfilesOutsideOrganization?: boolean; domains?: string[] },
	): Promise<Organization> {
		return this.request<Organization>("POST", "/organizations", {
			name,
			allow_profiles_outside_organization:
				options?.allowProfilesOutsideOrganization ?? false,
			domains: options?.domains,
		});
	}

	/**
	 * Get an organization by ID
	 */
	async getOrganization(organizationId: string): Promise<Organization> {
		return this.request<Organization>(
			"GET",
			`/organizations/${encodeURIComponent(organizationId)}`,
		);
	}

	/**
	 * List organizations
	 */
	async listOrganizations(options?: {
		limit?: number;
		before?: string;
		after?: string;
	}): Promise<{ data: Organization[]; listMetadata: { before: string | null; after: string | null } }> {
		const url = new URL("/organizations", WORKOS_API_BASE);
		if (options?.limit) url.searchParams.set("limit", options.limit.toString());
		if (options?.before) url.searchParams.set("before", options.before);
		if (options?.after) url.searchParams.set("after", options.after);

		return this.request<{
			data: Organization[];
			listMetadata: { before: string | null; after: string | null };
		}>("GET", url.pathname + url.search);
	}

	/**
	 * Create an SSO connection for an organization
	 */
	async createConnection(
		organizationId: string,
		connectionType: string,
	): Promise<Connection> {
		return this.request<Connection>("POST", "/connections", {
			organization_id: organizationId,
			connection_type: connectionType,
		});
	}

	/**
	 * Get a user by ID
	 */
	async getUser(userId: string): Promise<User> {
		return this.request<User>(
			"GET",
			`/user_management/users/${encodeURIComponent(userId)}`,
		);
	}

	/**
	 * Verify the API key is valid
	 */
	async verifyApiKey(): Promise<boolean> {
		try {
			await this.listOrganizations({ limit: 1 });
			return true;
		} catch {
			return false;
		}
	}
}

/**
 * Get WorkOS client from environment or throw
 */
export function getWorkOSClient(): WorkOSClient {
	const apiKey = process.env.WORKOS_API_KEY;
	const clientId = process.env.WORKOS_CLIENT_ID;

	if (!apiKey) {
		throw new NetworkError(
			"WORKOS_API_KEY environment variable is required for authentication",
		);
	}
	if (!clientId) {
		throw new NetworkError(
			"WORKOS_CLIENT_ID environment variable is required for authentication",
		);
	}

	return new WorkOSClient({ apiKey, clientId });
}
