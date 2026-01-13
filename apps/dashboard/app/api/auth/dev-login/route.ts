import { setSession } from "@/lib/auth/session";
import type { Session } from "@/lib/auth/workos";
import { NextResponse } from "next/server";

export async function GET() {
	// Only allow in development
	if (process.env.NODE_ENV !== "development") {
		return NextResponse.json(
			{ error: "Dev login only available in development mode" },
			{ status: 403 },
		);
	}

	// Create a mock dev session
	const devSession: Session = {
		user: {
			id: "dev-user-001",
			workosUserId: "dev_workos_001",
			email: "dev@localhost",
			firstName: "Dev",
			lastName: "User",
			profilePictureUrl: null,
		},
		expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
	};

	await setSession(devSession);

	return NextResponse.redirect(
		new URL("/", process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
	);
}
