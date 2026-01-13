import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const streamlitDetector: FrameworkDetector = {
	type: "python-streamlit",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { files, requirementsTxt, pyprojectToml } = context;
		let confidence = 0;
		let version: string | undefined;

		if (requirementsTxt) {
			const match = requirementsTxt.match(/^streamlit[=<>~!]*([\d.]+)?/im);
			if (match) {
				confidence += 50;
				version = match[1];
			}
		}

		if (pyprojectToml?.project?.dependencies) {
			const hasStreamlit = pyprojectToml.project.dependencies.some((d) =>
				d.startsWith("streamlit"),
			);
			if (hasStreamlit) {
				confidence += 50;
			}
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		const hasStreamlitConfig = files.some((f) => f.startsWith(".streamlit/"));
		if (hasStreamlitConfig) {
			confidence += 20;
		}

		const hasPyFiles = files.some((f) => f.endsWith(".py"));
		if (hasPyFiles) {
			confidence += 10;
		}

		const hasAppPy = files.includes("app.py") || files.includes("main.py");
		if (hasAppPy) {
			confidence += 10;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
