import { basename, resolve } from "node:path";
import { scan } from "@battery/scanner";
import { confirm } from "@inquirer/prompts";
import chalk from "chalk";
import { Command } from "commander";
import { deploy } from "../services/deploy.js";
import { extractToVault } from "../services/vault.js";
import { type DeployCommandOptions, NotImplementedError } from "../types.js";
import { isAuthenticated } from "../utils/config.js";
import {
	formatAuditSummary,
	formatCredentialSummary,
	formatFramework,
	success,
	warning,
} from "../utils/output.js";
import { createSpinner } from "../utils/spinner.js";

export const deployCommand = new Command("deploy")
	.description("Scan and deploy an application to Battery")
	.argument("[path]", "Path to the application directory", ".")
	.option("--skip-scan", "Skip credential and vulnerability scanning")
	.option("--dry-run", "Show what would be deployed without deploying")
	.option("-y, --yes", "Skip confirmation prompts")
	.action(async (pathArg: string, options: DeployCommandOptions) => {
		const projectPath = resolve(process.cwd(), pathArg);
		const projectName = basename(projectPath);

		console.log();
		console.log(chalk.bold("Battery Deploy"));
		console.log(chalk.dim(projectPath));
		console.log();

		// Step 1: Check auth
		const authenticated = await isAuthenticated();
		if (!authenticated) {
			warning("Not authenticated");
			console.log(
				chalk.dim("Run"),
				chalk.cyan("battery login"),
				chalk.dim("to authenticate"),
			);
			console.log();

			if (!options.yes) {
				const shouldContinue = await confirm({
					message: "Continue without authentication? (deploy will be stubbed)",
					default: true,
				});

				if (!shouldContinue) {
					console.log(chalk.dim("Cancelled"));
					return;
				}
			}
		}

		// Step 2: Scan project
		const spinner = createSpinner("Scanning project...").start();
		const scanResult = await scan(projectPath);
		spinner.succeed(`Detected: ${chalk.cyan(scanResult.framework.name)}`);

		// Step 3: Display framework info
		formatFramework(scanResult.framework);

		// Step 4: Handle credentials
		const allCredentials = [
			...scanResult.credentials.envFiles,
			...scanResult.credentials.hardcodedSecrets,
			...scanResult.credentials.configFiles,
		];

		if (allCredentials.length > 0) {
			formatCredentialSummary(scanResult.credentials);

			// Prompt for extraction
			if (!options.yes) {
				console.log();
				const shouldExtract = await confirm({
					message: "Extract these credentials to Battery vault?",
					default: true,
				});

				if (shouldExtract) {
					const extractSpinner = createSpinner(
						"Extracting to vault...",
					).start();
					try {
						await extractToVault("temp-project-id", allCredentials);
						extractSpinner.succeed("Credentials extracted to vault");
					} catch (error) {
						if (error instanceof NotImplementedError) {
							extractSpinner.warn("Vault extraction not yet implemented");
							console.log(
								chalk.dim(
									"  Credentials will be extracted when this feature is available",
								),
							);
						} else {
							throw error;
						}
					}
				}
			}
		} else {
			console.log();
			success("No credentials found");
		}

		// Step 5: Display audit results
		if (scanResult.audit.summary.total > 0) {
			formatAuditSummary(scanResult.audit);
		} else {
			success("No vulnerabilities found");
		}

		// Step 6: Confirm deploy
		if (!options.yes && !options.dryRun) {
			console.log();
			const shouldDeploy = await confirm({
				message: "Deploy to Battery?",
				default: true,
			});

			if (!shouldDeploy) {
				console.log(chalk.dim("Cancelled"));
				return;
			}
		}

		// Step 7: Deploy
		if (options.dryRun) {
			console.log();
			console.log(chalk.dim("Dry run - skipping deployment"));
			console.log();
			console.log(chalk.dim("Would deploy:"));
			console.log(chalk.dim(`  Project: ${projectName}`));
			console.log(chalk.dim(`  Framework: ${scanResult.framework.name}`));
			console.log(
				chalk.dim(
					`  Build: ${scanResult.framework.buildCommand || "auto-detected"}`,
				),
			);
			return;
		}

		console.log();
		const deploySpinner = createSpinner("Deploying to Battery...").start();

		try {
			const result = await deploy({
				projectPath,
				projectName,
				framework: scanResult.framework,
			});

			deploySpinner.succeed("Deployed successfully");
			console.log();
			console.log("  URL:", chalk.cyan(result.url));
		} catch (error) {
			if (error instanceof NotImplementedError) {
				deploySpinner.warn("Deployment not yet implemented");
				console.log();
				console.log(chalk.dim("  Deployment flow (coming soon):"));
				console.log(chalk.dim("  1. Create Vercel project"));
				console.log(
					chalk.dim("  2. Configure environment variables from vault"),
				);
				console.log(chalk.dim("  3. Deploy application"));
				console.log(chalk.dim("  4. Setup WorkOS auth gateway"));
				console.log(chalk.dim("  5. Configure custom domain"));
				console.log();
				console.log(
					chalk.dim("  Run"),
					chalk.cyan("battery scan"),
					chalk.dim("to preview your project"),
				);
			} else {
				throw error;
			}
		}
	});
