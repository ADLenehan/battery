import { config } from "dotenv";
import { resolve } from "node:path";

// Load environment variables from root .env file
config({ path: resolve(import.meta.dirname, "../../../.env") });

// Validate required environment variables for real service tests
export const ENV_VARS = {
	// Supabase
	SUPABASE_URL: process.env.SUPABASE_URL,
	SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
	// Vercel
	VERCEL_TOKEN: process.env.VERCEL_TOKEN,
	VERCEL_TEAM_ID: process.env.VERCEL_TEAM_ID,
	// WorkOS
	WORKOS_API_KEY: process.env.WORKOS_API_KEY,
	WORKOS_CLIENT_ID: process.env.WORKOS_CLIENT_ID,
} as const;

// Check which services have credentials configured
export const HAS_SUPABASE_CREDENTIALS = !!(
	ENV_VARS.SUPABASE_URL && ENV_VARS.SUPABASE_SECRET_KEY
);
export const HAS_VERCEL_CREDENTIALS = !!ENV_VARS.VERCEL_TOKEN;
export const HAS_WORKOS_CREDENTIALS = !!(
	ENV_VARS.WORKOS_API_KEY && ENV_VARS.WORKOS_CLIENT_ID
);

// Log credential status at test startup
console.log("\n📋 Test Environment:");
console.log(
	`  Supabase: ${HAS_SUPABASE_CREDENTIALS ? "✓ configured" : "✗ missing"}`,
);
console.log(
	`  Vercel:   ${HAS_VERCEL_CREDENTIALS ? "✓ configured" : "✗ missing"}`,
);
console.log(
	`  WorkOS:   ${HAS_WORKOS_CREDENTIALS ? "✓ configured" : "✗ missing"}`,
);
console.log();
