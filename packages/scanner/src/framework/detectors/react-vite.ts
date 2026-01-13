import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const reactViteDetector: FrameworkDetector = {
	type: "react-vite",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files } = context;
		let confidence = 0;

		const hasVite =
			packageJson?.devDependencies?.vite || packageJson?.dependencies?.vite;
		const hasReact = packageJson?.dependencies?.react;

		if (!hasVite || !hasReact) {
			return { detected: false, confidence: 0 };
		}

		confidence += 40;
		const version = packageJson?.dependencies?.react?.replace(/[\^~]/, "");

		const hasViteConfig = files.some((f) =>
			/^vite\.config\.(js|ts|mjs)$/.test(f),
		);
		if (hasViteConfig) {
			confidence += 25;
		}

		if (packageJson?.devDependencies?.["@vitejs/plugin-react"]) {
			confidence += 20;
		}

		if (files.includes("index.html")) {
			confidence += 10;
		}

		const hasSrcMain = files.some((f) =>
			/^src\/(main|index)\.(tsx?|jsx?)$/.test(f),
		);
		if (hasSrcMain) {
			confidence += 5;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
