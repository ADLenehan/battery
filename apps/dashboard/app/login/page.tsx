"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginContent() {
	const searchParams = useSearchParams();
	const error = searchParams.get("error");
	const redirect = searchParams.get("redirect");
	const gatewayReturn = searchParams.get("gateway_return");

	// Build login URL with appropriate parameters
	const loginParams = new URLSearchParams();
	if (redirect) {
		loginParams.set("redirect", redirect);
	}
	if (gatewayReturn) {
		loginParams.set("gateway_return", gatewayReturn);
	}

	const loginUrl = loginParams.toString()
		? `/api/auth/login?${loginParams.toString()}`
		: "/api/auth/login";

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-950">
			<div className="w-full max-w-md space-y-8 px-4">
				<div className="text-center">
					<h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">
						Battery
					</h1>
					<p className="mt-2 text-gray-600 dark:text-gray-400">
						Enterprise deployment platform
					</p>
				</div>

				{error && (
					<div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
						{error === "config_missing"
							? "SSO is not configured. Please set WORKOS_API_KEY, WORKOS_CLIENT_ID, and WORKOS_DEFAULT_CONNECTION or WORKOS_DEFAULT_ORGANIZATION."
							: "Authentication failed. Please try again."}
					</div>
				)}

				<a
					href={loginUrl}
					className="flex w-full items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-3 font-medium text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900 dark:hover:bg-gray-200 transition-colors"
				>
					Sign in with SSO
				</a>


				{process.env.NODE_ENV === "development" && (
					<div className="border-t border-gray-200 dark:border-gray-800 pt-6 mt-6">
						<p className="text-center text-xs text-gray-400 dark:text-gray-500 mb-3">
							Development only
						</p>
						<a
							href="/api/auth/dev-login"
							className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 dark:border-gray-700 px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
						>
							Bypass SSO (Dev Mode)
						</a>
					</div>
				)}
			</div>
		</div>
	);
}

export default function LoginPage() {
	return (
		<Suspense
			fallback={
				<div className="flex min-h-screen items-center justify-center">
					<div className="text-gray-500">Loading...</div>
				</div>
			}
		>
			<LoginContent />
		</Suspense>
	);
}
