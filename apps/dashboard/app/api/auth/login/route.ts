import { clientId, workos } from "@/lib/auth/workos";
import { NextResponse } from "next/server";

interface StatePayload {
	nonce: string;
	gatewayReturn?: string;
}

export async function GET(request: Request) {
	// Check for required environment variables
	if (!process.env.WORKOS_API_KEY || !process.env.WORKOS_CLIENT_ID) {
		console.error("Missing WorkOS configuration. Set WORKOS_API_KEY and WORKOS_CLIENT_ID environment variables.");
		return NextResponse.redirect(
			`${process.env.NEXT_PUBLIC_APP_URL || ""}/login?error=config_missing`,
		);
	}

	const { searchParams } = new URL(request.url);
	const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL}/api/auth/callback`;

	const organizationId = searchParams.get("organization");
	const connectionId = searchParams.get("connection");
	const gatewayReturn = searchParams.get("gateway_return");

	// Build state payload with optional gateway return URL
	const statePayload: StatePayload = {
		nonce: crypto.randomUUID(),
	};

	if (gatewayReturn) {
		statePayload.gatewayReturn = gatewayReturn;
	}

	// Encode state as base64 JSON
	const state = Buffer.from(JSON.stringify(statePayload)).toString("base64");

	// Get default connection or organization from env, or use query params
	const defaultConnection = process.env.WORKOS_DEFAULT_CONNECTION;
	const defaultOrganization = process.env.WORKOS_DEFAULT_ORGANIZATION;

	// Must have at least one of: connection, organization, or defaults
	const connection = connectionId || defaultConnection;
	const organization = organizationId || defaultOrganization;

	if (!connection && !organization) {
		console.error("No WorkOS connection or organization configured. Set WORKOS_DEFAULT_CONNECTION or WORKOS_DEFAULT_ORGANIZATION.");
		return NextResponse.redirect(
			`${process.env.NEXT_PUBLIC_APP_URL || ""}/login?error=config_missing`,
		);
	}

	const authorizationUrl = workos.sso.getAuthorizationUrl({
		clientId,
		redirectUri,
		state,
		...(connection && { connection }),
		...(organization && !connection && { organization }),
	});

	return NextResponse.redirect(authorizationUrl);
}
