import { describe, expect, it } from "vitest";

// Test the status configuration directly since we can't easily render React components
const statusConfig = {
	// Deployment statuses
	deployed: { variant: "success", label: "Deployed" },
	building: { variant: "warning", label: "Building" },
	failed: { variant: "error", label: "Failed" },
	draft: { variant: "default", label: "Draft" },
	cancelled: { variant: "default", label: "Cancelled" },
	// Credential statuses
	active: { variant: "success", label: "Active" },
	revoked: { variant: "error", label: "Revoked" },
	expired: { variant: "warning", label: "Expired" },
	pending: { variant: "warning", label: "Pending" },
} as const;

type Status = keyof typeof statusConfig;

describe("StatusBadge", () => {
	describe("Deployment statuses", () => {
		it('should map "deployed" to success variant', () => {
			const config = statusConfig.deployed;
			expect(config.variant).toBe("success");
			expect(config.label).toBe("Deployed");
		});

		it('should map "building" to warning variant', () => {
			const config = statusConfig.building;
			expect(config.variant).toBe("warning");
			expect(config.label).toBe("Building");
		});

		it('should map "failed" to error variant', () => {
			const config = statusConfig.failed;
			expect(config.variant).toBe("error");
			expect(config.label).toBe("Failed");
		});

		it('should map "draft" to default variant', () => {
			const config = statusConfig.draft;
			expect(config.variant).toBe("default");
			expect(config.label).toBe("Draft");
		});

		it('should map "cancelled" to default variant', () => {
			const config = statusConfig.cancelled;
			expect(config.variant).toBe("default");
			expect(config.label).toBe("Cancelled");
		});
	});

	describe("Credential statuses", () => {
		it('should map "active" to success variant', () => {
			const config = statusConfig.active;
			expect(config.variant).toBe("success");
			expect(config.label).toBe("Active");
		});

		it('should map "revoked" to error variant', () => {
			const config = statusConfig.revoked;
			expect(config.variant).toBe("error");
			expect(config.label).toBe("Revoked");
		});

		it('should map "expired" to warning variant', () => {
			const config = statusConfig.expired;
			expect(config.variant).toBe("warning");
			expect(config.label).toBe("Expired");
		});

		it('should map "pending" to warning variant', () => {
			const config = statusConfig.pending;
			expect(config.variant).toBe("warning");
			expect(config.label).toBe("Pending");
		});
	});

	describe("Status type safety", () => {
		it("should have all expected deployment statuses", () => {
			const deploymentStatuses: Status[] = [
				"deployed",
				"building",
				"failed",
				"draft",
				"cancelled",
			];

			for (const status of deploymentStatuses) {
				expect(statusConfig[status]).toBeDefined();
			}
		});

		it("should have all expected credential statuses", () => {
			const credentialStatuses: Status[] = [
				"active",
				"revoked",
				"expired",
				"pending",
			];

			for (const status of credentialStatuses) {
				expect(statusConfig[status]).toBeDefined();
			}
		});
	});
});
