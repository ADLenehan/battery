/**
 * Environment configuration for Battery CLI
 *
 * Required environment variables for full functionality:
 *
 * VERCEL_TOKEN - Vercel API token for deployments
 * VERCEL_TEAM_ID - (Optional) Vercel team ID for team deployments
 *
 * WORKOS_API_KEY - WorkOS API key for SSO
 * WORKOS_CLIENT_ID - WorkOS client ID for SSO
 *
 * SUPABASE_URL - Supabase project URL
 * SUPABASE_SECRET_KEY - Supabase secret key (for server-side operations)
 *
 * BATTERY_API_URL - (Optional) Battery API base URL, defaults to production
 */

export interface BatteryEnvConfig {
	// Vercel (required for deployment)
	vercelToken?: string;
	vercelTeamId?: string;

	// WorkOS (required for SSO)
	workosApiKey?: string;
	workosClientId?: string;

	// Supabase (required for backend)
	supabaseUrl?: string;
	supabaseSecretKey?: string;
	supabasePublishableKey?: string;

	// Battery
	batteryApiUrl?: string;
}

/**
 * Load environment configuration
 */
export function loadEnvConfig(): BatteryEnvConfig {
	return {
		// Vercel
		vercelToken: process.env.VERCEL_TOKEN,
		vercelTeamId: process.env.VERCEL_TEAM_ID,

		// WorkOS
		workosApiKey: process.env.WORKOS_API_KEY,
		workosClientId: process.env.WORKOS_CLIENT_ID,

		// Supabase (support both new and legacy env var names)
		supabaseUrl: process.env.SUPABASE_URL,
		supabaseSecretKey:
			process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_KEY,
		supabasePublishableKey:
			process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY,

		// Battery
		batteryApiUrl: process.env.BATTERY_API_URL || "https://api.battery.dev",
	};
}

/**
 * Check which services are configured
 */
export function checkServicesConfigured(): {
	vercel: boolean;
	workos: boolean;
	supabase: boolean;
	all: boolean;
} {
	const config = loadEnvConfig();

	const vercel = Boolean(config.vercelToken);
	const workos = Boolean(config.workosApiKey && config.workosClientId);
	const supabase = Boolean(config.supabaseUrl && config.supabaseSecretKey);

	return {
		vercel,
		workos,
		supabase,
		all: vercel && workos && supabase,
	};
}

/**
 * Get missing required environment variables for a specific operation
 */
export function getMissingEnvVars(
	operation: "deploy" | "auth" | "vault" | "all",
): string[] {
	const missing: string[] = [];
	const config = loadEnvConfig();

	if (operation === "deploy" || operation === "all") {
		if (!config.vercelToken) missing.push("VERCEL_TOKEN");
		if (!config.supabaseUrl) missing.push("SUPABASE_URL");
		if (!config.supabaseSecretKey) missing.push("SUPABASE_SECRET_KEY");
	}

	if (operation === "auth" || operation === "all") {
		if (!config.workosApiKey) missing.push("WORKOS_API_KEY");
		if (!config.workosClientId) missing.push("WORKOS_CLIENT_ID");
	}

	if (operation === "vault" || operation === "all") {
		if (!config.supabaseUrl) missing.push("SUPABASE_URL");
		if (!config.supabaseSecretKey) missing.push("SUPABASE_SECRET_KEY");
	}

	// Deduplicate
	return [...new Set(missing)];
}
