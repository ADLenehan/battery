import { NetworkError } from "../utils/errors.js";

const WORKOS_API_BASE = "https://api.workos.com";

export interface DeviceCodeResponse {
	deviceCode: string;
	userCode: string;
	verificationUri: string;
	expiresIn: number;
	interval: number;
}

export interface TokenResponse {
	accessToken: string;
	expiresIn: number;
	user: {
		id: string;
		email: string;
		name: string;
	};
}

export interface User {
	id: string;
	email: string;
	name: string;
}

// WorkOS device authorization response
interface WorkOSDeviceAuthResponse {
	device_code: string;
	user_code: string;
	verification_uri: string;
	verification_uri_complete: string;
	expires_in: number;
	interval: number;
}

// WorkOS token response
interface WorkOSTokenResponse {
	access_token: string;
	refresh_token?: string;
	token_type: string;
	expires_in: number;
}

// WorkOS user info response
interface WorkOSUserInfo {
	sub: string;
	email: string;
	email_verified: boolean;
	name?: string;
	given_name?: string;
	family_name?: string;
	picture?: string;
}

// Polling error response from WorkOS
interface WorkOSErrorResponse {
	error: string;
	error_description?: string;
}

function getClientId(): string {
	const clientId = process.env.WORKOS_CLIENT_ID;
	if (!clientId) {
		throw new NetworkError(
			"WORKOS_CLIENT_ID environment variable is required for authentication",
		);
	}
	return clientId;
}

/**
 * Initiate the device authorization flow with WorkOS.
 * Returns a device code and user code for the user to enter in their browser.
 */
export async function initiateDeviceFlow(): Promise<DeviceCodeResponse> {
	const clientId = getClientId();

	const response = await fetch(
		`${WORKOS_API_BASE}/user_management/authorize/device`,
		{
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({
				client_id: clientId,
				scope: "openid profile email",
			}).toString(),
		},
	);

	if (!response.ok) {
		const errorText = await response.text();
		throw new NetworkError(
			`Failed to initiate device flow: ${response.status} ${errorText}`,
		);
	}

	const data = (await response.json()) as WorkOSDeviceAuthResponse;

	return {
		deviceCode: data.device_code,
		userCode: data.user_code,
		verificationUri: data.verification_uri_complete || data.verification_uri,
		expiresIn: data.expires_in,
		interval: data.interval,
	};
}

/**
 * Poll WorkOS for the access token after the user has authenticated.
 * Implements proper polling interval and handles authorization_pending responses.
 */
export async function pollForToken(deviceCode: string): Promise<TokenResponse> {
	const clientId = getClientId();
	let pollInterval = 5; // seconds - WorkOS default
	const maxAttempts = 120; // 10 minutes max (120 * 5s)

	for (let attempt = 0; attempt < maxAttempts; attempt++) {
		// Wait before polling (except first attempt)
		if (attempt > 0) {
			await sleep(pollInterval * 1000);
		}

		const response = await fetch(`${WORKOS_API_BASE}/user_management/token`, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({
				client_id: clientId,
				grant_type: "urn:ietf:params:oauth:grant-type:device_code",
				device_code: deviceCode,
			}).toString(),
		});

		if (response.ok) {
			const tokenData = (await response.json()) as WorkOSTokenResponse;
			const userInfo = await getUserInfo(tokenData.access_token);

			return {
				accessToken: tokenData.access_token,
				expiresIn: tokenData.expires_in,
				user: userInfo,
			};
		}

		// Parse error response safely
		let errorData: WorkOSErrorResponse;
		try {
			errorData = (await response.json()) as WorkOSErrorResponse;
		} catch {
			// Response body is not valid JSON (e.g., HTML error page, gateway timeout)
			throw new NetworkError(
				`Authentication service returned an unexpected response (${response.status}). Please try again.`,
			);
		}

		switch (errorData.error) {
			case "authorization_pending":
				// User hasn't completed authorization yet, keep polling
				continue;

			case "slow_down":
				// Polling too fast, increase the interval for subsequent requests
				pollInterval = Math.min(pollInterval + 5, 30);
				continue;

			case "expired_token":
				throw new NetworkError(
					"Device code expired. Please run 'battery login' again.",
				);

			case "access_denied":
				throw new NetworkError("Authorization was denied by the user.");

			default:
				throw new NetworkError(
					`Authentication failed: ${errorData.error_description || errorData.error}`,
				);
		}
	}

	throw new NetworkError(
		"Authentication timed out. The browser authentication was not completed in time. Please run 'battery login' again.",
	);
}

/**
 * Get user information from WorkOS using the access token.
 */
export async function getUserInfo(token: string): Promise<User> {
	const response = await fetch(`${WORKOS_API_BASE}/user_management/userinfo`, {
		method: "GET",
		headers: {
			Authorization: `Bearer ${token}`,
		},
	});

	if (!response.ok) {
		const errorText = await response.text();
		throw new NetworkError(
			`Failed to get user info: ${response.status} ${errorText}`,
		);
	}

	const data = (await response.json()) as WorkOSUserInfo;

	// Build display name from available fields
	const name =
		data.name ||
		[data.given_name, data.family_name].filter(Boolean).join(" ") ||
		data.email;

	return {
		id: data.sub,
		email: data.email,
		name,
	};
}

/**
 * Helper to sleep for a given number of milliseconds
 */
function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
