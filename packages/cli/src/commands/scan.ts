import { resolve } from "node:path";
import { scan } from "@battery/scanner";
import chalk from "chalk";
import { Command } from "commander";
import type { ScanCommandOptions } from "../types.js";
import { formatScanResult } from "../utils/output.js";
import { createSpinner } from "../utils/spinner.js";

export const scanCommand = new Command("scan")
	.description("Scan a project for framework, credentials, and vulnerabilities")
	.argument("[path]", "Path to the application directory", ".")
	.option("--json", "Output results as JSON")
	.option("--skip-audit", "Skip dependency vulnerability audit")
	.option("--skip-credentials", "Skip credential scanning")
	.action(async (pathArg: string, options: ScanCommandOptions) => {
		const projectPath = resolve(process.cwd(), pathArg);

		// If JSON output, suppress spinners and just output result
		if (options.json) {
			const result = await scan(projectPath, {
				skipAudit: options.skipAudit,
				skipCredentials: options.skipCredentials,
			});
			console.log(JSON.stringify(result, null, 2));
			return;
		}

		// Interactive output with spinners
		console.log();
		console.log(chalk.bold("Battery Scan"));
		console.log(chalk.dim(projectPath));
		console.log();

		const spinner = createSpinner("Scanning...").start();

		const result = await scan(projectPath, {
			skipAudit: options.skipAudit,
			skipCredentials: options.skipCredentials,
		});

		spinner.succeed(`Scan complete in ${result.duration}ms`);

		// Display results using formatters
		formatScanResult(result);
		console.log();
	});
