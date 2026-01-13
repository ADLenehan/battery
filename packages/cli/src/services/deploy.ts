import { loadEnvConfig } from "../config/env.js";
import type { FrameworkInfo } from "../types.js";
import { NetworkError } from "../utils/errors.js";
import { getSupabaseClient } from "./supabase.js";
import {
	type VercelDeployment,
	getVercelClient,
	mapFrameworkToVercel,
} from "./vercel.js";

/**
 * Generate a cryptographically secure random secret
 */
function generateBypassSecret(): string {
	const array = new Uint8Array(32);
	crypto.getRandomValues(array);
	return Array.from(array, (byte) => byte.toString(16).padStart(2, "0")).join(
		"",
	);
}

export interface DeployOptions {
	projectPath: string;
	projectName: string;
	framework: FrameworkInfo;
	environment?: "production" | "staging";
	organizationId?: string;
}

export interface DeployResult {
	url: string;
	gatewayUrl: string;
	vercelUrl: string;
	deploymentId: string;
	projectId: string;
	vercelProjectId: string;
	vercelDeploymentId: string;
	gatewayEnabled: boolean;
}

/**
 * Deploy an application to Vercel via Battery
 *
 * Flow:
 * 1. Create or get Battery project in Supabase
 * 2. Create or get Vercel project
 * 3. Fetch credentials from vault and set as env vars
 * 4. Trigger deployment
 * 5. Wait for deployment to complete
 * 6. Update Battery project with deployment URL
 */
export async function deploy(options: DeployOptions): Promise<DeployResult> {
	const vercel = getVercelClient();
	const supabase = getSupabaseClient();

	// Step 1: Get or create Battery project
	const slug = options.projectName.toLowerCase().replace(/[^a-z0-9-]/g, "-");
	let batteryProject = await supabase.getProjectBySlug(slug);

	if (!batteryProject) {
		if (!options.organizationId) {
			throw new NetworkError(
				"Organization ID is required to create a new project. Run `battery login` first.",
			);
		}
		batteryProject = await supabase.createProject({
			name: options.projectName,
			slug,
			organizationId: options.organizationId,
		});
	}

	// Step 2: Get or create Vercel project
	let vercelProject = await vercel.getProject(slug);

	if (!vercelProject) {
		const vercelFramework = mapFrameworkToVercel(options.framework);

		vercelProject = await vercel.createProject({
			name: slug,
			framework: vercelFramework ?? undefined,
			buildCommand: options.framework.buildCommand,
			outputDirectory: options.framework.outputDirectory,
		});

		// Update Battery project with Vercel project ID
		await supabase.updateProject(batteryProject.id, {
			vercelProjectId: vercelProject.id,
		});
	}

	// Step 3: Get credentials from vault and set as environment variables
	// Note: Edge Function may fail with Invalid JWT if not deployed or misconfigured
	let credentials: Record<string, string> = {};
	try {
		credentials = await supabase.getProjectCredentialsForDeployment(
			batteryProject.id,
		);
	} catch {
		// Edge function not available or auth error - continue without credentials
		// This is expected in development/test environments
	}

	if (Object.keys(credentials).length > 0) {
		const envVars = Object.entries(credentials).map(([key, value]) => ({
			key,
			value,
			target: ["production", "preview", "development"] as Array<
				"production" | "preview" | "development"
			>,
			type: "encrypted" as const,
		}));

		await vercel.setEnvironmentVariables(vercelProject.id, envVars);
	}

	// Step 4: Trigger deployment
	// For now, we'll use a placeholder deployment approach
	// In production, this would upload files or connect to a Git repo
	const deployment = await createDeploymentForProject(
		vercel,
		vercelProject.id,
		options,
	);

	// Step 5: Wait for deployment to complete
	const readyDeployment = await vercel.waitForDeployment(deployment.id, {
		timeout: 600000, // 10 minutes
	});

	// Step 6: Update Battery project with deployment ID and URL
	const vercelUrl = `https://${readyDeployment.url}`;
	await supabase.updateProject(batteryProject.id, {
		vercelDeploymentId: readyDeployment.id,
		vercelDeploymentUrl: vercelUrl,
	});

	// Step 7: Setup auth gateway (SSO protection)
	let gatewayResult: AuthGatewayResult | null = null;
	try {
		gatewayResult = await setupAuthGateway(batteryProject.id, vercelProject.id);
	} catch (error) {
		// Gateway setup may fail - log but continue
		console.warn("Warning: Could not setup auth gateway:", error);
	}

	// Return gateway URL as primary URL if gateway is enabled
	const gatewayUrl = gatewayResult?.gatewayUrl || "";
	const gatewayEnabled = Boolean(gatewayResult?.gatewayUrl);
	const primaryUrl = gatewayEnabled ? gatewayUrl : vercelUrl;

	return {
		url: primaryUrl,
		gatewayUrl,
		vercelUrl,
		deploymentId: readyDeployment.id,
		projectId: batteryProject.id,
		vercelProjectId: vercelProject.id,
		vercelDeploymentId: readyDeployment.id,
		gatewayEnabled,
	};
}

/**
 * Create a deployment for the project
 * This is a simplified version - full implementation would handle file uploads
 */
async function createDeploymentForProject(
	vercel: ReturnType<typeof getVercelClient>,
	projectId: string,
	_options: DeployOptions,
): Promise<VercelDeployment> {
	// For MVP, we create a deployment with minimal files
	// Full implementation would:
	// 1. Build the project locally
	// 2. Upload built files to Vercel
	// 3. Or connect to Git and trigger from there

	return vercel.createDeployment(projectId, [], {
		target: "production",
		meta: {
			deployedBy: "battery-cli",
		},
	});
}

export interface AuthGatewayResult {
	gatewayUrl: string;
	vercelUrl: string;
	bypassSecretStored: boolean;
	protectionEnabled: boolean;
}

/**
 * Setup auth gateway for a deployed application
 * This configures Vercel deployment protection and returns the gateway URL
 *
 * Flow:
 * 1. Generate a bypass secret for programmatic access
 * 2. Store the bypass secret in Supabase vault
 * 3. Enable Vercel deployment protection
 * 4. Set bypass secret as Vercel env var
 * 5. Construct and return the gateway URL
 */
export async function setupAuthGateway(
	projectId: string,
	vercelProjectId: string,
): Promise<AuthGatewayResult> {
	const vercel = getVercelClient();
	const supabase = getSupabaseClient();
	const config = loadEnvConfig();

	// Step 1: Generate bypass secret
	const bypassSecret = generateBypassSecret();

	// Step 2: Store bypass secret in vault
	let bypassSecretStored = false;
	try {
		await supabase.storeBypassSecret(projectId, bypassSecret);
		bypassSecretStored = true;
	} catch (error) {
		// Vault may not be available in development - continue with warning
		console.warn("Warning: Could not store bypass secret in vault:", error);
	}

	// Step 3: Enable Vercel deployment protection
	let protectionEnabled = false;
	try {
		await vercel.enableDeploymentProtection(vercelProjectId, "password");
		protectionEnabled = true;
	} catch (error) {
		// Protection may fail if not on Pro/Enterprise plan - continue
		console.warn("Warning: Could not enable deployment protection:", error);
	}

	// Step 4: Set bypass secret as Vercel env var (even if protection failed)
	if (bypassSecretStored) {
		try {
			await vercel.setProtectionBypass(vercelProjectId, bypassSecret);
		} catch (error) {
			console.warn("Warning: Could not set protection bypass:", error);
		}
	}

	// Step 5: Construct gateway URL
	const supabaseUrl = config.supabaseUrl || "";
	const gatewayUrl = `${supabaseUrl}/functions/v1/auth-gateway/${projectId}`;

	// Get the direct Vercel URL for reference
	const vercelProject = await vercel.getProject(vercelProjectId);
	const vercelUrl = vercelProject
		? `https://${vercelProject.name}.vercel.app`
		: "";

	// Step 6: Update project with gateway config
	await supabase.updateProject(projectId, {
		gatewayEnabled: true,
		gatewayUrl,
	});

	return {
		gatewayUrl,
		vercelUrl,
		bypassSecretStored,
		protectionEnabled,
	};
}

/**
 * Get deployment status
 */
export async function getDeploymentStatus(deploymentId: string): Promise<{
	state: string;
	url: string | null;
	error: string | null;
}> {
	const vercel = getVercelClient();
	const deployment = await vercel.getDeployment(deploymentId);

	return {
		state: deployment.readyState,
		url: deployment.readyState === "READY" ? `https://${deployment.url}` : null,
		error:
			deployment.readyState === "ERROR"
				? (deployment.aliasError?.message ?? "Deployment failed")
				: null,
	};
}
