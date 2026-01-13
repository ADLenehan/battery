#!/usr/bin/env node

import { Command } from "commander";
import { deployCommand } from "./commands/deploy.js";
import { loginCommand } from "./commands/login.js";
import { logoutCommand } from "./commands/logout.js";
import { scanCommand } from "./commands/scan.js";
import { whoamiCommand } from "./commands/whoami.js";
import { handleError, setupGracefulShutdown } from "./utils/errors.js";

const program = new Command()
	.name("battery")
	.description(
		"Deploy AI-generated internal tools with enterprise infrastructure",
	)
	.version("0.0.1");

program.addCommand(deployCommand);
program.addCommand(scanCommand);
program.addCommand(loginCommand);
program.addCommand(logoutCommand);
program.addCommand(whoamiCommand);

setupGracefulShutdown();

program.parseAsync(process.argv).catch(handleError);
