import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const staticHtmlDetector: FrameworkDetector = {
	type: "static-html",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { packageJson, files, requirementsTxt } = context;
		let confidence = 0;

		if (
			packageJson?.dependencies &&
			Object.keys(packageJson.dependencies).length > 0
		) {
			return { detected: false, confidence: 0 };
		}

		if (requirementsTxt && requirementsTxt.trim().length > 0) {
			return { detected: false, confidence: 0 };
		}

		const hasIndexHtml = files.includes("index.html");
		if (hasIndexHtml) {
			confidence += 50;
		}

		const htmlFiles = files.filter((f) => f.endsWith(".html"));
		if (htmlFiles.length > 0) {
			confidence += 20;
		}

		const cssFiles = files.filter((f) => f.endsWith(".css"));
		if (cssFiles.length > 0) {
			confidence += 15;
		}

		const jsFiles = files.filter((f) => f.endsWith(".js"));
		if (jsFiles.length > 0 && jsFiles.length < 10) {
			confidence += 15;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
		};
	},
};
