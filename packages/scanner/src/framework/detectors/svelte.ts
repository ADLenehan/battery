import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const svelteDetector: FrameworkDetector = {
	type: "svelte",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files } = context;
		let confidence = 0;
		let version: string | undefined;

		const isSvelteKit =
			packageJson?.devDependencies?.["@sveltejs/kit"] ||
			packageJson?.dependencies?.["@sveltejs/kit"];

		if (isSvelteKit) {
			return { detected: false, confidence: 0 };
		}

		if (
			packageJson?.devDependencies?.svelte ||
			packageJson?.dependencies?.svelte
		) {
			confidence += 50;
			version = (
				packageJson.devDependencies?.svelte || packageJson.dependencies?.svelte
			)?.replace(/[\^~]/, "");
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		const hasSvelteFiles = files.some((f) => f.endsWith(".svelte"));
		if (hasSvelteFiles) {
			confidence += 25;
		}

		const hasSvelteConfig = files.some((f) =>
			/^svelte\.config\.(js|ts|mjs)$/.test(f),
		);
		if (hasSvelteConfig) {
			confidence += 15;
		}

		const hasViteConfig = files.some((f) =>
			/^vite\.config\.(js|ts|mjs)$/.test(f),
		);
		if (hasViteConfig) {
			confidence += 10;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};

export const sveltekitDetector: FrameworkDetector = {
	type: "sveltekit",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files } = context;
		let confidence = 0;
		let version: string | undefined;

		if (
			packageJson?.devDependencies?.["@sveltejs/kit"] ||
			packageJson?.dependencies?.["@sveltejs/kit"]
		) {
			confidence += 60;
			version = (
				packageJson.devDependencies?.["@sveltejs/kit"] ||
				packageJson.dependencies?.["@sveltejs/kit"]
			)?.replace(/[\^~]/, "");
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		const hasSvelteConfig = files.some((f) =>
			/^svelte\.config\.(js|ts|mjs)$/.test(f),
		);
		if (hasSvelteConfig) {
			confidence += 20;
		}

		const hasRoutesDir = files.some(
			(f) => f.startsWith("src/routes/") || f.includes("+page.svelte"),
		);
		if (hasRoutesDir) {
			confidence += 15;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
