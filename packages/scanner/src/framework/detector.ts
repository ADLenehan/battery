import type {
	FrameworkCategory,
	FrameworkInfo,
	FrameworkType,
} from "@battery/shared";
import type {
	DetectionContext,
	DetectionResult,
	FrameworkDetector,
} from "../types.js";
import {
	readPackageJson,
	readPyProjectToml,
	readRequirementsTxt,
} from "../utils/fs.js";
import { glob } from "../utils/glob.js";

import { nextjsDetector } from "./detectors/nextjs.js";
import { fastapiDetector } from "./detectors/python-fastapi.js";
import { flaskDetector } from "./detectors/python-flask.js";
import { streamlitDetector } from "./detectors/python-streamlit.js";
import { reactCraDetector } from "./detectors/react-cra.js";
import { reactViteDetector } from "./detectors/react-vite.js";
import { staticHtmlDetector } from "./detectors/static-html.js";
import { svelteDetector, sveltekitDetector } from "./detectors/svelte.js";
import { vueDetector } from "./detectors/vue.js";

const DETECTORS: FrameworkDetector[] = [
	nextjsDetector,
	sveltekitDetector,
	reactViteDetector,
	reactCraDetector,
	vueDetector,
	svelteDetector,
	streamlitDetector,
	flaskDetector,
	fastapiDetector,
	staticHtmlDetector,
];

const FRAMEWORK_METADATA: Record<
	FrameworkType,
	{
		category: FrameworkCategory;
		name: string;
		buildCommand?: string;
		outputDirectory?: string;
		devCommand?: string;
	}
> = {
	nextjs: {
		category: "javascript",
		name: "Next.js",
		buildCommand: "npm run build",
		outputDirectory: ".next",
		devCommand: "npm run dev",
	},
	"react-vite": {
		category: "javascript",
		name: "React (Vite)",
		buildCommand: "npm run build",
		outputDirectory: "dist",
		devCommand: "npm run dev",
	},
	"react-cra": {
		category: "javascript",
		name: "React (Create React App)",
		buildCommand: "npm run build",
		outputDirectory: "build",
		devCommand: "npm start",
	},
	vue: {
		category: "javascript",
		name: "Vue.js",
		buildCommand: "npm run build",
		outputDirectory: "dist",
		devCommand: "npm run dev",
	},
	svelte: {
		category: "javascript",
		name: "Svelte",
		buildCommand: "npm run build",
		outputDirectory: "dist",
		devCommand: "npm run dev",
	},
	sveltekit: {
		category: "javascript",
		name: "SvelteKit",
		buildCommand: "npm run build",
		outputDirectory: ".svelte-kit",
		devCommand: "npm run dev",
	},
	"python-streamlit": {
		category: "python",
		name: "Streamlit",
		devCommand: "streamlit run app.py",
	},
	"python-flask": {
		category: "python",
		name: "Flask",
		devCommand: "flask run",
	},
	"python-fastapi": {
		category: "python",
		name: "FastAPI",
		devCommand: "uvicorn main:app --reload",
	},
	"static-html": {
		category: "static",
		name: "Static HTML",
		outputDirectory: ".",
	},
	unknown: {
		category: "static",
		name: "Unknown",
	},
};

export async function detectFramework(rootDir: string): Promise<FrameworkInfo> {
	const context = await buildContext(rootDir);

	const results: Array<{
		detector: FrameworkDetector;
		result: DetectionResult;
	}> = [];

	for (const detector of DETECTORS) {
		const result = await detector.detect(context);
		if (result.detected) {
			results.push({ detector, result });
		}
	}

	results.sort((a, b) => b.result.confidence - a.result.confidence);

	if (results.length === 0) {
		return createUnknownFramework();
	}

	const best = results[0];
	return buildFrameworkInfo(best.detector.type, best.result);
}

async function buildContext(rootDir: string): Promise<DetectionContext> {
	const files = await glob("**/*", {
		cwd: rootDir,
		maxDepth: 4,
	});

	const [packageJson, requirementsTxt, pyprojectToml] = await Promise.all([
		readPackageJson(rootDir),
		readRequirementsTxt(rootDir),
		readPyProjectToml(rootDir),
	]);

	return { rootDir, files, packageJson, requirementsTxt, pyprojectToml };
}

function createUnknownFramework(): FrameworkInfo {
	return {
		type: "unknown",
		category: "static",
		name: "Unknown",
		confidence: 0,
	};
}

function buildFrameworkInfo(
	type: FrameworkType,
	result: DetectionResult,
): FrameworkInfo {
	const metadata = FRAMEWORK_METADATA[type];
	return {
		type,
		category: metadata.category,
		name: metadata.name,
		version: result.version,
		buildCommand: metadata.buildCommand,
		outputDirectory: metadata.outputDirectory,
		devCommand: metadata.devCommand,
		confidence: result.confidence,
	};
}
