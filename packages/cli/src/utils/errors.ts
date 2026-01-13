import chalk from "chalk";

export const ExitCode = {
	Success: 0,
	GeneralError: 1,
	InvalidArgument: 2,
	ConfigError: 3,
	NetworkError: 4,
	AuthError: 5,
	ScanError: 6,
	DeployError: 7,
} as const;

export type ExitCodeType = (typeof ExitCode)[keyof typeof ExitCode];

export class BatteryError extends Error {
	exitCode: ExitCodeType;

	constructor(message: string, exitCode: ExitCodeType = ExitCode.GeneralError) {
		super(message);
		this.name = "BatteryError";
		this.exitCode = exitCode;
	}
}

export class AuthRequiredError extends BatteryError {
	constructor(message = "Authentication required. Run `battery login` first.") {
		super(message, ExitCode.AuthError);
		this.name = "AuthRequiredError";
	}
}

export class ConfigError extends BatteryError {
	constructor(message: string) {
		super(message, ExitCode.ConfigError);
		this.name = "ConfigError";
	}
}

export class NetworkError extends BatteryError {
	constructor(message: string) {
		super(message, ExitCode.NetworkError);
		this.name = "NetworkError";
	}
}

export function handleError(error: unknown): never {
	if (error instanceof BatteryError) {
		console.error(chalk.red("Error:"), error.message);
		process.exit(error.exitCode);
	}

	if (error instanceof Error) {
		console.error(chalk.red("Error:"), error.message);
		if (process.env.DEBUG) {
			console.error(chalk.dim(error.stack));
		}
		process.exit(ExitCode.GeneralError);
	}

	console.error(chalk.red("An unexpected error occurred"));
	process.exit(ExitCode.GeneralError);
}

export function setupGracefulShutdown(): void {
	process.on("SIGINT", () => {
		console.log();
		console.log(chalk.dim("Interrupted"));
		process.exit(ExitCode.GeneralError);
	});

	process.on("SIGTERM", () => {
		process.exit(ExitCode.GeneralError);
	});
}
