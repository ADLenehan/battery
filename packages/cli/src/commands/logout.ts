import chalk from "chalk";
import { Command } from "commander";
import { clearConfig, isAuthenticated } from "../utils/config.js";
import { success } from "../utils/output.js";

export const logoutCommand = new Command("logout")
	.description("Log out of Battery")
	.action(async () => {
		const authenticated = await isAuthenticated();

		if (!authenticated) {
			console.log(chalk.dim("Not logged in"));
			return;
		}

		await clearConfig();
		success("Logged out");
	});
