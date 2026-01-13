import ora, { type Ora } from "ora";

// Check if we're in a CI environment or non-interactive terminal
const isCI = process.env.CI === "true" || !process.stdout.isTTY;

export function createSpinner(text: string): Ora {
	return ora({
		text,
		// Disable spinner animation in CI
		isEnabled: !isCI,
	});
}

export async function withSpinner<T>(
	text: string,
	fn: () => Promise<T>,
): Promise<T> {
	const spinner = createSpinner(text);
	spinner.start();

	try {
		const result = await fn();
		spinner.succeed();
		return result;
	} catch (error) {
		spinner.fail();
		throw error;
	}
}

export async function withSpinnerMessage<T>(
	text: string,
	successMessage: string,
	fn: () => Promise<T>,
): Promise<T> {
	const spinner = createSpinner(text);
	spinner.start();

	try {
		const result = await fn();
		spinner.succeed(successMessage);
		return result;
	} catch (error) {
		spinner.fail();
		throw error;
	}
}
