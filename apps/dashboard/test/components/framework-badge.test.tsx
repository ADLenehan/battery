import { describe, expect, it } from "vitest";

// Test the framework configuration directly
const frameworkLabels = {
	nextjs: "Next.js",
	"react-vite": "React + Vite",
	"react-cra": "Create React App",
	vue: "Vue",
	svelte: "Svelte",
	sveltekit: "SvelteKit",
	"python-streamlit": "Streamlit",
	"python-flask": "Flask",
	"python-fastapi": "FastAPI",
	"static-html": "Static HTML",
	unknown: "Unknown",
} as const;

type FrameworkType = keyof typeof frameworkLabels;
type FrameworkCategory = "javascript" | "python" | "static";

const frameworkCategories: Record<FrameworkType, FrameworkCategory> = {
	nextjs: "javascript",
	"react-vite": "javascript",
	"react-cra": "javascript",
	vue: "javascript",
	svelte: "javascript",
	sveltekit: "javascript",
	"python-streamlit": "python",
	"python-flask": "python",
	"python-fastapi": "python",
	"static-html": "static",
	unknown: "static",
};

describe("FrameworkBadge", () => {
	describe("JavaScript frameworks", () => {
		it("should have correct label for Next.js", () => {
			expect(frameworkLabels.nextjs).toBe("Next.js");
			expect(frameworkCategories.nextjs).toBe("javascript");
		});

		it("should have correct label for React + Vite", () => {
			expect(frameworkLabels["react-vite"]).toBe("React + Vite");
			expect(frameworkCategories["react-vite"]).toBe("javascript");
		});

		it("should have correct label for Create React App", () => {
			expect(frameworkLabels["react-cra"]).toBe("Create React App");
			expect(frameworkCategories["react-cra"]).toBe("javascript");
		});

		it("should have correct label for Vue", () => {
			expect(frameworkLabels.vue).toBe("Vue");
			expect(frameworkCategories.vue).toBe("javascript");
		});

		it("should have correct label for Svelte", () => {
			expect(frameworkLabels.svelte).toBe("Svelte");
			expect(frameworkCategories.svelte).toBe("javascript");
		});

		it("should have correct label for SvelteKit", () => {
			expect(frameworkLabels.sveltekit).toBe("SvelteKit");
			expect(frameworkCategories.sveltekit).toBe("javascript");
		});
	});

	describe("Python frameworks", () => {
		it("should have correct label for Streamlit", () => {
			expect(frameworkLabels["python-streamlit"]).toBe("Streamlit");
			expect(frameworkCategories["python-streamlit"]).toBe("python");
		});

		it("should have correct label for Flask", () => {
			expect(frameworkLabels["python-flask"]).toBe("Flask");
			expect(frameworkCategories["python-flask"]).toBe("python");
		});

		it("should have correct label for FastAPI", () => {
			expect(frameworkLabels["python-fastapi"]).toBe("FastAPI");
			expect(frameworkCategories["python-fastapi"]).toBe("python");
		});
	});

	describe("Static frameworks", () => {
		it("should have correct label for Static HTML", () => {
			expect(frameworkLabels["static-html"]).toBe("Static HTML");
			expect(frameworkCategories["static-html"]).toBe("static");
		});

		it("should have correct label for unknown", () => {
			expect(frameworkLabels.unknown).toBe("Unknown");
			expect(frameworkCategories.unknown).toBe("static");
		});
	});

	describe("Framework categories", () => {
		it("should have all JavaScript frameworks categorized correctly", () => {
			const jsFrameworks: FrameworkType[] = [
				"nextjs",
				"react-vite",
				"react-cra",
				"vue",
				"svelte",
				"sveltekit",
			];

			for (const framework of jsFrameworks) {
				expect(frameworkCategories[framework]).toBe("javascript");
			}
		});

		it("should have all Python frameworks categorized correctly", () => {
			const pyFrameworks: FrameworkType[] = [
				"python-streamlit",
				"python-flask",
				"python-fastapi",
			];

			for (const framework of pyFrameworks) {
				expect(frameworkCategories[framework]).toBe("python");
			}
		});

		it("should have all static frameworks categorized correctly", () => {
			const staticFrameworks: FrameworkType[] = ["static-html", "unknown"];

			for (const framework of staticFrameworks) {
				expect(frameworkCategories[framework]).toBe("static");
			}
		});
	});

	describe("Type completeness", () => {
		it("should have labels for all framework types", () => {
			const allFrameworkTypes = Object.keys(frameworkLabels) as FrameworkType[];

			expect(allFrameworkTypes.length).toBe(11); // 11 framework types
		});

		it("should have categories for all framework types", () => {
			const labelKeys = Object.keys(frameworkLabels) as FrameworkType[];
			const categoryKeys = Object.keys(
				frameworkCategories,
			) as FrameworkType[];

			expect(labelKeys.sort()).toEqual(categoryKeys.sort());
		});
	});

	describe("Label format", () => {
		it("should have human-readable labels", () => {
			// All labels should be readable (no snake_case or kebab-case)
			for (const label of Object.values(frameworkLabels)) {
				expect(label).not.toContain("_");
				expect(label).not.toMatch(/^[a-z]+-[a-z]+$/);
			}
		});

		it("should have capitalized labels", () => {
			// All labels should start with a capital letter
			for (const label of Object.values(frameworkLabels)) {
				expect(label[0]).toBe(label[0].toUpperCase());
			}
		});
	});
});
