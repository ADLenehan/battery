import { exec as nodeExec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(nodeExec);

export interface ExecResult {
	stdout: string;
	stderr: string;
}

export interface ExecOptions {
	cwd?: string;
	timeout?: number;
	env?: Record<string, string>;
}

export async function exec(
	command: string,
	options: ExecOptions = {},
): Promise<ExecResult> {
	const { cwd, timeout = 60000, env } = options;

	try {
		const result = await execAsync(command, {
			cwd,
			timeout,
			env: env ? { ...process.env, ...env } : process.env,
			maxBuffer: 10 * 1024 * 1024,
		});
		return {
			stdout: result.stdout,
			stderr: result.stderr,
		};
	} catch (error) {
		if (isExecError(error)) {
			return {
				stdout: error.stdout || "",
				stderr: error.stderr || "",
			};
		}
		throw error;
	}
}

interface ExecError extends Error {
	stdout?: string;
	stderr?: string;
	code?: number;
}

function isExecError(error: unknown): error is ExecError {
	return (
		error instanceof Error &&
		("stdout" in error || "stderr" in error || "code" in error)
	);
}

export async function commandExists(command: string): Promise<boolean> {
	try {
		const { stdout } = await exec(`which ${command}`);
		return stdout.trim().length > 0;
	} catch {
		return false;
	}
}
