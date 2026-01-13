import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const nextjsDetector: FrameworkDetector = {
	type: "nextjs",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files } = context;
		let confidence = 0;
		let version: string | undefined;

		if (packageJson?.dependencies?.next) {
			confidence += 50;
			version = packageJson.dependencies.next.replace(/[\^~]/, "");
		}

		const configFiles = ["next.config.js", "next.config.ts", "next.config.mjs"];
		for (const config of configFiles) {
			if (files.includes(config)) {
				confidence += 30;
				break;
			}
		}

		const hasAppDir = files.some(
			(f) => f.startsWith("app/") || f.startsWith("src/app/"),
		);
		const hasPagesDir = files.some(
			(f) => f.startsWith("pages/") || f.startsWith("src/pages/"),
		);

		if (hasAppDir) {
			confidence += 15;
		} else if (hasPagesDir) {
			confidence += 10;
		}

		if (files.includes(".next")) {
			confidence += 5;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
			metadata: {
				router: hasAppDir ? "app" : hasPagesDir ? "pages" : "unknown",
			},
		};
	},
};
