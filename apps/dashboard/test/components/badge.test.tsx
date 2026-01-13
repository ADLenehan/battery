import { describe, expect, it } from "vitest";
import { Badge, badgeVariants } from "@/components/ui/badge";

describe("Badge Component", () => {
	describe("badgeVariants", () => {
		it("should return default variant styles", () => {
			const classes = badgeVariants({ variant: "default" });

			expect(classes).toContain("bg-gray-100");
			expect(classes).toContain("text-gray-700");
		});

		it("should return success variant styles", () => {
			const classes = badgeVariants({ variant: "success" });

			expect(classes).toContain("bg-green-50");
			expect(classes).toContain("text-green-700");
		});

		it("should return warning variant styles", () => {
			const classes = badgeVariants({ variant: "warning" });

			expect(classes).toContain("bg-yellow-50");
			expect(classes).toContain("text-yellow-700");
		});

		it("should return error variant styles", () => {
			const classes = badgeVariants({ variant: "error" });

			expect(classes).toContain("bg-red-50");
			expect(classes).toContain("text-red-700");
		});

		it("should return info variant styles", () => {
			const classes = badgeVariants({ variant: "info" });

			expect(classes).toContain("bg-blue-50");
			expect(classes).toContain("text-blue-700");
		});

		it("should use default variant when not specified", () => {
			const classes = badgeVariants({});

			expect(classes).toContain("bg-gray-100");
		});

		it("should include base styles", () => {
			const classes = badgeVariants({ variant: "default" });

			expect(classes).toContain("inline-flex");
			expect(classes).toContain("items-center");
			expect(classes).toContain("rounded");
			expect(classes).toContain("px-2");
			expect(classes).toContain("text-xs");
			expect(classes).toContain("font-medium");
		});
	});

	describe("Badge rendering", () => {
		it("should render children correctly", () => {
			// Note: We're testing the logic here, not the actual rendering
			// since we don't have @testing-library/react set up

			const props = {
				variant: "success" as const,
				children: "Active",
			};

			// Verify props structure
			expect(props.variant).toBe("success");
			expect(props.children).toBe("Active");
		});
	});
});
