import chalk from "chalk";
import { Command } from "commander";
import { getUser } from "../utils/config.js";

export const whoamiCommand = new Command("whoami")
	.description("Show current authenticated user")
	.option("--json", "Output as JSON")
	.action(async (options: { json?: boolean }) => {
		const auth = await getUser();

		if (!auth) {
			console.log(chalk.dim("Not logged in"));
			console.log(
				chalk.dim("Run"),
				chalk.cyan("battery login"),
				chalk.dim("to authenticate"),
			);
			return;
		}

		if (options.json) {
			console.log(JSON.stringify(auth.user, null, 2));
			return;
		}

		console.log(chalk.bold(auth.user.name));
		console.log(chalk.dim(auth.user.email));
	});
