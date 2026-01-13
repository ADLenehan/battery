import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const reactCraDetector: FrameworkDetector = {
	type: "react-cra",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files } = context;
		let confidence = 0;
		let version: string | undefined;

		if (packageJson?.dependencies?.["react-scripts"]) {
			confidence += 60;
			version = packageJson.dependencies.react?.replace(/[\^~]/, "");
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		if (packageJson?.dependencies?.react) {
			confidence += 20;
		}

		const hasSrcApp = files.some((f) => /^src\/App\.(tsx?|jsx?)$/.test(f));
		if (hasSrcApp) {
			confidence += 10;
		}

		if (files.includes("public/index.html")) {
			confidence += 10;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
