import { setSession } from "@/lib/auth/session";
import {
	type Session,
	type SessionUser,
	clientId,
	workos,
} from "@/lib/auth/workos";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

interface StatePayload {
	nonce: string;
	gatewayReturn?: string;
}

function getSupabaseClient() {
	const url = process.env.SUPABASE_URL;
	const key = process.env.SUPABASE_SECRET_KEY;
	if (!url || !key) {
		throw new Error("Missing Supabase configuration");
	}
	return createClient(url, key);
}

function parseState(state: string | null): StatePayload | null {
	if (!state) return null;
	try {
		return JSON.parse(Buffer.from(state, "base64").toString());
	} catch {
		return null;
	}
}

function buildGatewayCallbackUrl(
	session: Session,
	gatewayReturn: string,
	userId: string,
): string {
	const supabaseUrl = process.env.SUPABASE_URL;
	if (!supabaseUrl) {
		throw new Error("SUPABASE_URL not configured");
	}

	// Encode session for gateway
	const sessionToken = Buffer.from(JSON.stringify(session)).toString("base64");

	const callbackUrl = new URL(`${supabaseUrl}/functions/v1/gateway-callback`);
	callbackUrl.searchParams.set("token", sessionToken);
	callbackUrl.searchParams.set("return", gatewayReturn);
	callbackUrl.searchParams.set("user_id", userId);

	return callbackUrl.toString();
}

export async function GET(request: Request) {
	const { searchParams } = new URL(request.url);
	const code = searchParams.get("code");
	const error = searchParams.get("error");
	const state = searchParams.get("state");

	// Parse state to check for gateway return
	const statePayload = parseState(state);

	if (error) {
		console.error("SSO error:", error);
		return NextResponse.redirect(
			`${process.env.NEXT_PUBLIC_APP_URL}/login?error=${error}`,
		);
	}

	if (!code) {
		return NextResponse.redirect(
			`${process.env.NEXT_PUBLIC_APP_URL}/login?error=missing_code`,
		);
	}

	try {
		const supabase = getSupabaseClient();
		const result = await workos.sso.getProfileAndToken({
			code,
			clientId,
		});

		const profile = result.profile;
		const organizationId = (result as { organizationId?: string })
			.organizationId;

		// Upsert user in Supabase
		const { data: user, error: userError } = await supabase
			.from("users")
			.upsert(
				{
					workos_user_id: profile.id,
					email: profile.email,
					first_name: profile.firstName ?? null,
					last_name: profile.lastName ?? null,
					profile_picture_url:
						(profile as { profilePictureUrl?: string }).profilePictureUrl ??
						null,
				},
				{ onConflict: "workos_user_id" },
			)
			.select()
			.single();

		if (userError) {
			console.error("User upsert error:", userError);
			return NextResponse.redirect(
				`${process.env.NEXT_PUBLIC_APP_URL}/login?error=user_error`,
			);
		}

		// If organization is provided, sync it
		if (organizationId) {
			try {
				const workosOrg =
					await workos.organizations.getOrganization(organizationId);

				const { data: org, error: orgError } = await supabase
					.from("organizations")
					.upsert(
						{
							workos_org_id: workosOrg.id,
							name: workosOrg.name,
							slug: workosOrg.name.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
						},
						{ onConflict: "workos_org_id" },
					)
					.select()
					.single();

				if (!orgError && org) {
					await supabase.from("org_members").upsert(
						{
							organization_id: org.id,
							user_id: user.id,
							role: "member",
						},
						{ onConflict: "organization_id,user_id" },
					);
				}
			} catch (orgErr) {
				console.error("Organization sync error:", orgErr);
			}
		}

		const sessionUser: SessionUser = {
			id: user.id,
			workosUserId: profile.id,
			email: profile.email,
			firstName: profile.firstName ?? null,
			lastName: profile.lastName ?? null,
			profilePictureUrl:
				(profile as { profilePictureUrl?: string }).profilePictureUrl ?? null,
		};

		const session: Session = {
			user: sessionUser,
			expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
		};

		await setSession(session);

		// Log audit event
		await supabase.from("audit_logs").insert({
			user_id: user.id,
			event_type: "access",
			action: "logged_in",
			resource_type: "user",
			resource_name: profile.email,
			details: statePayload?.gatewayReturn
				? "SSO login successful (gateway redirect)"
				: "SSO login successful",
		});

		// If this was a gateway-initiated login, redirect to gateway callback
		if (statePayload?.gatewayReturn) {
			const gatewayCallbackUrl = buildGatewayCallbackUrl(
				session,
				statePayload.gatewayReturn,
				user.id,
			);
			return NextResponse.redirect(gatewayCallbackUrl);
		}

		// Normal dashboard login
		return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/`);
	} catch (err) {
		console.error("Auth callback error:", err);
		return NextResponse.redirect(
			`${process.env.NEXT_PUBLIC_APP_URL}/login?error=auth_failed`,
		);
	}
}
