import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import {
	AuthRequiredError,
	BatteryError,
	ConfigError,
	ExitCode,
	NetworkError,
} from "../../src/utils/errors.js";
import { NotImplementedError } from "../../src/types.js";

describe("Error Classes", () => {
	describe("BatteryError", () => {
		it("should create error with message", () => {
			const error = new BatteryError("Test error");

			expect(error.message).toBe("Test error");
			expect(error.name).toBe("BatteryError");
			expect(error.exitCode).toBe(ExitCode.GeneralError);
		});

		it("should create error with custom exit code", () => {
			const error = new BatteryError("Custom error", ExitCode.NetworkError);

			expect(error.message).toBe("Custom error");
			expect(error.exitCode).toBe(ExitCode.NetworkError);
		});

		it("should be instanceof Error", () => {
			const error = new BatteryError("Test");

			expect(error instanceof Error).toBe(true);
			expect(error instanceof BatteryError).toBe(true);
		});
	});

	describe("AuthRequiredError", () => {
		it("should have default message", () => {
			const error = new AuthRequiredError();

			expect(error.message).toContain("Authentication required");
			expect(error.message).toContain("battery login");
		});

		it("should have custom message", () => {
			const error = new AuthRequiredError("Custom auth message");

			expect(error.message).toBe("Custom auth message");
		});

		it("should have AuthError exit code", () => {
			const error = new AuthRequiredError();

			expect(error.exitCode).toBe(ExitCode.AuthError);
		});

		it("should have correct name", () => {
			const error = new AuthRequiredError();

			expect(error.name).toBe("AuthRequiredError");
		});

		it("should be instanceof BatteryError", () => {
			const error = new AuthRequiredError();

			expect(error instanceof BatteryError).toBe(true);
			expect(error instanceof AuthRequiredError).toBe(true);
		});
	});

	describe("ConfigError", () => {
		it("should create with message", () => {
			const error = new ConfigError("Invalid config file");

			expect(error.message).toBe("Invalid config file");
			expect(error.exitCode).toBe(ExitCode.ConfigError);
			expect(error.name).toBe("ConfigError");
		});

		it("should be instanceof BatteryError", () => {
			const error = new ConfigError("Test");

			expect(error instanceof BatteryError).toBe(true);
		});
	});

	describe("NetworkError", () => {
		it("should create with message", () => {
			const error = new NetworkError("Connection failed");

			expect(error.message).toBe("Connection failed");
			expect(error.exitCode).toBe(ExitCode.NetworkError);
			expect(error.name).toBe("NetworkError");
		});

		it("should be instanceof BatteryError", () => {
			const error = new NetworkError("Test");

			expect(error instanceof BatteryError).toBe(true);
		});
	});

	describe("NotImplementedError", () => {
		it("should create with feature name", () => {
			const error = new NotImplementedError("OAuth login");

			expect(error.message).toContain("OAuth login");
			expect(error.message).toContain("not yet implemented");
			expect(error.name).toBe("NotImplementedError");
		});

		it("should be instanceof Error", () => {
			const error = new NotImplementedError("Test feature");

			expect(error instanceof Error).toBe(true);
		});
	});
});

describe("Exit Codes", () => {
	it("should have correct values", () => {
		expect(ExitCode.Success).toBe(0);
		expect(ExitCode.GeneralError).toBe(1);
		expect(ExitCode.InvalidArgument).toBe(2);
		expect(ExitCode.ConfigError).toBe(3);
		expect(ExitCode.NetworkError).toBe(4);
		expect(ExitCode.AuthError).toBe(5);
		expect(ExitCode.ScanError).toBe(6);
		expect(ExitCode.DeployError).toBe(7);
	});

	it("should be readonly", () => {
		// TypeScript const assertion ensures this at compile time
		// Runtime check just verifies the values are stable
		const codes = Object.values(ExitCode);
		expect(codes.length).toBe(8);
	});
});

describe("handleError", () => {
	const mockExit = vi.fn();
	const mockConsoleError = vi.fn();

	beforeEach(() => {
		vi.spyOn(process, "exit").mockImplementation(mockExit as never);
		vi.spyOn(console, "error").mockImplementation(mockConsoleError);
	});

	afterEach(() => {
		vi.restoreAllMocks();
		mockExit.mockClear();
		mockConsoleError.mockClear();
	});

	it("should handle BatteryError", async () => {
		const { handleError } = await import("../../src/utils/errors.js");

		const error = new NetworkError("Connection timeout");

		try {
			handleError(error);
		} catch {
			// handleError calls process.exit which is mocked to throw
		}

		expect(mockConsoleError).toHaveBeenCalled();
		expect(mockExit).toHaveBeenCalledWith(ExitCode.NetworkError);
	});

	it("should handle generic Error", async () => {
		const { handleError } = await import("../../src/utils/errors.js");

		const error = new Error("Generic error");

		try {
			handleError(error);
		} catch {
			// handleError calls process.exit which is mocked to throw
		}

		expect(mockConsoleError).toHaveBeenCalled();
		expect(mockExit).toHaveBeenCalledWith(ExitCode.GeneralError);
	});

	it("should handle non-Error objects", async () => {
		const { handleError } = await import("../../src/utils/errors.js");

		try {
			handleError("string error");
		} catch {
			// handleError calls process.exit which is mocked to throw
		}

		expect(mockConsoleError).toHaveBeenCalled();
		expect(mockExit).toHaveBeenCalledWith(ExitCode.GeneralError);
	});
});

describe("Error instanceof checks", () => {
	it("should correctly identify error types", () => {
		const authError = new AuthRequiredError();
		const configError = new ConfigError("test");
		const networkError = new NetworkError("test");
		const notImplemented = new NotImplementedError("test");
		const genericError = new Error("test");

		// All Battery errors should be instanceof BatteryError
		expect(authError instanceof BatteryError).toBe(true);
		expect(configError instanceof BatteryError).toBe(true);
		expect(networkError instanceof BatteryError).toBe(true);

		// NotImplementedError is NOT a BatteryError (it's a separate class)
		expect(notImplemented instanceof BatteryError).toBe(false);
		expect(notImplemented instanceof Error).toBe(true);

		// Generic errors should not be BatteryError
		expect(genericError instanceof BatteryError).toBe(false);
	});

	it("should allow catching specific error types", () => {
		function throwNetworkError() {
			throw new NetworkError("Network issue");
		}

		try {
			throwNetworkError();
		} catch (error) {
			if (error instanceof NetworkError) {
				expect(error.exitCode).toBe(ExitCode.NetworkError);
			} else {
				throw new Error("Should have caught NetworkError");
			}
		}
	});
});

describe("Error messages", () => {
	it("should provide useful error messages", () => {
		const authError = new AuthRequiredError();
		expect(authError.message).toContain("login");

		const networkError = new NetworkError("API returned 500");
		expect(networkError.message).toContain("500");

		const configError = new ConfigError("JSON parse error at line 5");
		expect(configError.message).toContain("line 5");
	});
});
