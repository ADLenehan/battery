import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const vueDetector: FrameworkDetector = {
	type: "vue",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files } = context;
		let confidence = 0;
		let version: string | undefined;

		if (packageJson?.dependencies?.vue) {
			confidence += 50;
			version = packageJson.dependencies.vue.replace(/[\^~]/, "");
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		const hasVueFiles = files.some((f) => f.endsWith(".vue"));
		if (hasVueFiles) {
			confidence += 25;
		}

		const hasViteConfig = files.some((f) =>
			/^vite\.config\.(js|ts|mjs)$/.test(f),
		);
		if (hasViteConfig) {
			confidence += 10;
		}

		if (packageJson?.devDependencies?.["@vitejs/plugin-vue"]) {
			confidence += 10;
		}

		if (files.includes("vue.config.js")) {
			confidence += 10;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
