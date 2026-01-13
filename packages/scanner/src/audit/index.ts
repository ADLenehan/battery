import { join } from "node:path";
import type { AuditResult, FrameworkCategory } from "@battery/shared";
import { exists } from "../utils/fs.js";
import { runNpmAudit } from "./npm-audit.js";
import { runPipAudit } from "./pip-audit.js";

export async function auditDependencies(
	rootDir: string,
	category?: FrameworkCategory,
): Promise<AuditResult> {
	const hasPackageJson = await exists(join(rootDir, "package.json"));
	const hasPackageLock = await exists(join(rootDir, "package-lock.json"));
	const hasPnpmLock = await exists(join(rootDir, "pnpm-lock.yaml"));
	const hasYarnLock = await exists(join(rootDir, "yarn.lock"));

	const hasRequirements = await exists(join(rootDir, "requirements.txt"));
	const hasPyproject = await exists(join(rootDir, "pyproject.toml"));

	if (
		category === "python" ||
		(!hasPackageJson && (hasRequirements || hasPyproject))
	) {
		return runPipAudit(rootDir);
	}

	if (hasPackageJson && (hasPackageLock || hasPnpmLock || hasYarnLock)) {
		return runNpmAudit(rootDir);
	}

	return {
		packageManager: "none",
		vulnerabilities: [],
		summary: {
			total: 0,
			bySeverity: { critical: 0, high: 0, moderate: 0, low: 0, info: 0 },
			fixable: 0,
		},
	};
}

export { runNpmAudit } from "./npm-audit.js";
export { runPipAudit } from "./pip-audit.js";
