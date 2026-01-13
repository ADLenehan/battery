import type { CredentialFinding } from "../types.js";
import { getSupabaseClient } from "./supabase.js";

export interface VaultCredential {
	key: string;
	value: string;
	source: string;
}

/**
 * Extract credentials from scan results and store them in the Battery vault
 */
export async function extractToVault(
	projectId: string,
	credentials: CredentialFinding[],
): Promise<void> {
	const supabase = getSupabaseClient();

	// Convert credential findings to vault format
	const vaultCredentials = credentials
		.filter((cred) => cred.value) // Only store credentials with values
		.map((cred) => ({
			key: cred.key,
			value: cred.value as string,
			source: `${cred.source}:${cred.file}:${cred.line}`,
		}));

	if (vaultCredentials.length === 0) {
		return;
	}

	await supabase.storeCredentials(projectId, vaultCredentials);
}

/**
 * List credential keys for a project (values are not returned for security)
 */
export async function listCredentials(
	projectId: string,
): Promise<Array<{ id: string; key: string; source: string }>> {
	const supabase = getSupabaseClient();
	return supabase.listCredentialKeys(projectId);
}

/**
 * Get a decrypted credential value
 */
export async function getCredentialValue(credentialId: string): Promise<string> {
	const supabase = getSupabaseClient();
	return supabase.getCredentialValue(credentialId);
}

/**
 * Delete a credential from the vault
 */
export async function deleteCredential(credentialId: string): Promise<void> {
	const supabase = getSupabaseClient();
	await supabase.deleteCredential(credentialId);
}

/**
 * Get all credentials for deployment (as environment variables)
 */
export async function getCredentialsForDeployment(
	projectId: string,
): Promise<Record<string, string>> {
	const supabase = getSupabaseClient();
	return supabase.getProjectCredentialsForDeployment(projectId);
}
