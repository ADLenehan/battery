import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const flaskDetector: FrameworkDetector = {
	type: "python-flask",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { files, requirementsTxt, pyprojectToml } = context;
		let confidence = 0;
		let version: string | undefined;

		if (requirementsTxt) {
			const match = requirementsTxt.match(/^flask[=<>~!]*([\d.]+)?/im);
			if (match) {
				confidence += 50;
				version = match[1];
			}
		}

		if (pyprojectToml?.project?.dependencies) {
			const hasFlask = pyprojectToml.project.dependencies.some((d) =>
				d.toLowerCase().startsWith("flask"),
			);
			if (hasFlask) {
				confidence += 50;
			}
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		const hasAppPy = files.includes("app.py");
		if (hasAppPy) {
			confidence += 20;
		}

		const hasTemplates = files.some((f) => f.startsWith("templates/"));
		if (hasTemplates) {
			confidence += 15;
		}

		const hasStatic = files.some((f) => f.startsWith("static/"));
		if (hasStatic) {
			confidence += 10;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
