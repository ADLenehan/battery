import { randomBytes } from "node:crypto";

/**
 * Generate a unique test identifier with battery-test prefix
 * Used for creating test resources that can be easily identified and cleaned up
 */
export function generateTestId(prefix = "battery-test"): string {
	const timestamp = Date.now().toString(36);
	const random = randomBytes(4).toString("hex");
	return `${prefix}-${timestamp}-${random}`;
}

/**
 * Generate a unique project slug for testing
 */
export function generateTestSlug(): string {
	return generateTestId("bt");
}

/**
 * Generate a unique project name for testing
 */
export function generateTestProjectName(): string {
	return `Battery Test ${Date.now()}`;
}

/**
 * Wait for a condition to be true with polling
 */
export async function waitForCondition(
	condition: () => Promise<boolean>,
	options?: { timeout?: number; interval?: number },
): Promise<void> {
	const timeout = options?.timeout ?? 30000;
	const interval = options?.interval ?? 1000;
	const startTime = Date.now();

	while (Date.now() - startTime < timeout) {
		if (await condition()) {
			return;
		}
		await sleep(interval);
	}

	throw new Error(`Condition not met within ${timeout}ms`);
}

/**
 * Sleep for a specified duration
 */
export function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Create a test cleanup tracker for managing resources created during tests
 */
export function createCleanupTracker<T>() {
	const resources: T[] = [];

	return {
		track: (resource: T) => {
			resources.push(resource);
			return resource;
		},
		getAll: () => [...resources],
		clear: () => {
			resources.length = 0;
		},
		cleanup: async (cleanupFn: (resource: T) => Promise<void>) => {
			for (const resource of resources) {
				try {
					await cleanupFn(resource);
				} catch {
					// Ignore cleanup errors - resource may already be deleted
				}
			}
			resources.length = 0;
		},
	};
}

/**
 * Retry a function with exponential backoff
 */
export async function retry<T>(
	fn: () => Promise<T>,
	options?: { maxAttempts?: number; initialDelay?: number },
): Promise<T> {
	const maxAttempts = options?.maxAttempts ?? 3;
	const initialDelay = options?.initialDelay ?? 1000;

	let lastError: Error | undefined;

	for (let attempt = 1; attempt <= maxAttempts; attempt++) {
		try {
			return await fn();
		} catch (error) {
			lastError = error as Error;
			if (attempt < maxAttempts) {
				const delay = initialDelay * 2 ** (attempt - 1);
				await sleep(delay);
			}
		}
	}

	throw lastError;
}

/**
 * Skip test if a condition is not met (returns skip reason or undefined)
 */
export function skipIf(condition: boolean, reason: string): string | undefined {
	return condition ? reason : undefined;
}

/**
 * Create a simple mock credential finding for testing
 */
export function createMockCredentialFinding(overrides?: {
	key?: string;
	value?: string;
	type?: string;
	severity?: "critical" | "high" | "medium" | "low";
	source?: "env-file" | "hardcoded" | "config-file";
	file?: string;
	line?: number;
}) {
	// Use hasOwnProperty to distinguish between "not provided" and "explicitly undefined"
	const hasValue = overrides && Object.prototype.hasOwnProperty.call(overrides, "value");
	const value = hasValue ? overrides.value : "test-value-12345";

	return {
		key: overrides?.key ?? "TEST_API_KEY",
		value,
		type: (overrides?.type ?? "api-key") as "api-key",
		severity: overrides?.severity ?? ("high" as const),
		source: overrides?.source ?? ("env-file" as const),
		file: overrides?.file ?? ".env",
		line: overrides?.line ?? 1,
		suggestion: "Extract to Battery vault",
		canAutoFix: true,
		maskedValue: value ? "test-***-12345" : undefined,
	};
}

/**
 * Create a mock scan result for testing
 */
export function createMockScanResult(overrides?: {
	frameworkType?: string;
	credentialsCount?: number;
	vulnerabilitiesCount?: number;
}) {
	const credentialsCount = overrides?.credentialsCount ?? 0;
	const credentials = Array.from({ length: credentialsCount }, (_, i) =>
		createMockCredentialFinding({ key: `TEST_KEY_${i}` }),
	);

	return {
		framework: {
			type: (overrides?.frameworkType ?? "nextjs") as "nextjs",
			name: "Next.js",
			category: "javascript" as const,
			confidence: 95,
			buildCommand: "npm run build",
			outputDirectory: ".next",
			devCommand: "npm run dev",
		},
		credentials: {
			envFiles: credentials.filter((c) => c.source === "env-file"),
			hardcodedSecrets: credentials.filter((c) => c.source === "hardcoded"),
			configFiles: credentials.filter((c) => c.source === "config-file"),
			summary: {
				total: credentialsCount,
				bySeverity: {
					critical: 0,
					high: credentialsCount,
					medium: 0,
					low: 0,
				},
				autoFixable: credentialsCount,
			},
		},
		audit: {
			packageManager: "npm" as const,
			vulnerabilities: [],
			summary: {
				total: overrides?.vulnerabilitiesCount ?? 0,
				bySeverity: {
					critical: 0,
					high: 0,
					moderate: 0,
					low: 0,
					info: 0,
				},
				fixable: 0,
			},
		},
		timing: {
			framework: 100,
			credentials: 200,
			audit: 300,
			total: 600,
		},
	};
}
