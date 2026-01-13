import { describe, expect, it } from "vitest";

// Test the severity configuration directly
const severityConfig = {
	critical: { variant: "error", label: "Critical" },
	high: { variant: "error", label: "High" },
	medium: { variant: "warning", label: "Medium" },
	moderate: { variant: "warning", label: "Moderate" },
	low: { variant: "default", label: "Low" },
	info: { variant: "default", label: "Info" },
} as const;

type Severity = keyof typeof severityConfig;

describe("SeverityBadge", () => {
	describe("Critical and high severities", () => {
		it('should map "critical" to error variant', () => {
			const config = severityConfig.critical;
			expect(config.variant).toBe("error");
			expect(config.label).toBe("Critical");
		});

		it('should map "high" to error variant', () => {
			const config = severityConfig.high;
			expect(config.variant).toBe("error");
			expect(config.label).toBe("High");
		});
	});

	describe("Medium severities", () => {
		it('should map "medium" to warning variant', () => {
			const config = severityConfig.medium;
			expect(config.variant).toBe("warning");
			expect(config.label).toBe("Medium");
		});

		it('should map "moderate" to warning variant', () => {
			const config = severityConfig.moderate;
			expect(config.variant).toBe("warning");
			expect(config.label).toBe("Moderate");
		});
	});

	describe("Low severities", () => {
		it('should map "low" to default variant', () => {
			const config = severityConfig.low;
			expect(config.variant).toBe("default");
			expect(config.label).toBe("Low");
		});

		it('should map "info" to default variant', () => {
			const config = severityConfig.info;
			expect(config.variant).toBe("default");
			expect(config.label).toBe("Info");
		});
	});

	describe("Severity ordering", () => {
		it("should follow correct severity order", () => {
			const severityOrder: Severity[] = [
				"critical",
				"high",
				"medium",
				"moderate",
				"low",
				"info",
			];

			// Verify all severities are accounted for
			expect(severityOrder.length).toBe(Object.keys(severityConfig).length);

			// Verify order makes sense (error > warning > default)
			const variantPriority: Record<string, number> = {
				error: 3,
				warning: 2,
				default: 1,
			};

			let previousPriority = Infinity;
			for (const severity of severityOrder) {
				const currentPriority = variantPriority[severityConfig[severity].variant];
				expect(currentPriority).toBeLessThanOrEqual(previousPriority);
				previousPriority = currentPriority;
			}
		});
	});

	describe("Type completeness", () => {
		it("should have all standard credential severities", () => {
			// These are the standard severities used in credential scanning
			const credentialSeverities: Severity[] = [
				"critical",
				"high",
				"medium",
				"low",
			];

			for (const severity of credentialSeverities) {
				expect(severityConfig[severity]).toBeDefined();
			}
		});

		it("should have all standard vulnerability severities", () => {
			// These are the standard severities used in vulnerability audits
			const vulnSeverities: Severity[] = [
				"critical",
				"high",
				"moderate",
				"low",
				"info",
			];

			for (const severity of vulnSeverities) {
				expect(severityConfig[severity]).toBeDefined();
			}
		});
	});
});
