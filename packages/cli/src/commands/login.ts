import chalk from "chalk";
import { Command } from "commander";
import { initiateDeviceFlow, pollForToken } from "../services/auth.js";
import { readConfig, writeConfig } from "../utils/config.js";
import { handleError } from "../utils/errors.js";
import { success } from "../utils/output.js";
import { createSpinner } from "../utils/spinner.js";

export const loginCommand = new Command("login")
	.description("Authenticate with Battery")
	.action(async () => {
		try {
			console.log();
			console.log(chalk.bold("Battery Login"));
			console.log();

			// Step 1: Initiate device flow
			const spinner = createSpinner("Initiating login...").start();
			const deviceCode = await initiateDeviceFlow();
			spinner.stop();

			// Step 2: Display user code and URL
			console.log("Open this URL in your browser:");
			console.log();
			console.log("  ", chalk.cyan(deviceCode.verificationUri));
			console.log();
			console.log("Enter code:", chalk.bold(deviceCode.userCode));
			console.log();

			// Step 3: Poll for token
			const pollSpinner =
				createSpinner("Waiting for authentication...").start();
			const token = await pollForToken(deviceCode.deviceCode);
			pollSpinner.succeed("Authenticated");

			// Step 4: Save token (preserve existing config fields like defaultOrg)
			const existingConfig = await readConfig();
			await writeConfig({
				...existingConfig,
				auth: {
					token: token.accessToken,
					expiresAt: new Date(
						Date.now() + token.expiresIn * 1000,
					).toISOString(),
					user: token.user,
				},
			});

			console.log();
			success(`Logged in as ${chalk.bold(token.user.email)}`);
		} catch (error) {
			handleError(error);
		}
	});
