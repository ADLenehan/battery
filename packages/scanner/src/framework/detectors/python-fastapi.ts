import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../../types.js";

export const fastapiDetector: FrameworkDetector = {
	type: "python-fastapi",

	async detect(context: DetectionContext): Promise<DetectionResult> {
		const { files, requirementsTxt, pyprojectToml } = context;
		let confidence = 0;
		let version: string | undefined;

		if (requirementsTxt) {
			const match = requirementsTxt.match(/^fastapi[=<>~!]*([\d.]+)?/im);
			if (match) {
				confidence += 50;
				version = match[1];
			}

			const hasUvicorn = /^uvicorn/im.test(requirementsTxt);
			if (hasUvicorn) {
				confidence += 15;
			}
		}

		if (pyprojectToml?.project?.dependencies) {
			const hasFastAPI = pyprojectToml.project.dependencies.some((d) =>
				d.toLowerCase().startsWith("fastapi"),
			);
			if (hasFastAPI) {
				confidence += 50;
			}

			const hasUvicorn = pyprojectToml.project.dependencies.some((d) =>
				d.toLowerCase().startsWith("uvicorn"),
			);
			if (hasUvicorn) {
				confidence += 15;
			}
		}

		if (!confidence) {
			return { detected: false, confidence: 0 };
		}

		const hasMainPy = files.includes("main.py");
		if (hasMainPy) {
			confidence += 15;
		}

		const hasAppDir = files.some((f) => f.startsWith("app/"));
		if (hasAppDir) {
			confidence += 10;
		}

		return {
			detected: confidence >= 50,
			confidence: Math.min(confidence, 100),
			version,
		};
	},
};
