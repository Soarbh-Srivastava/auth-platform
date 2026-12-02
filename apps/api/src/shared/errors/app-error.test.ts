import { describe, expect, it } from "vitest";
import { AppError } from "./ app-error";

describe("AppError", () => {
  it("sets the expected error properties", () => {
    const appError = new AppError(400, "VALIDATION_ERROR", "Invalid request");

    expect(appError).toBeInstanceOf(Error);
    expect(appError).toBeInstanceOf(AppError);
    expect(appError.statusCode).toBe(400);
    expect(appError.code).toBe("VALIDATION_ERROR");
    expect(appError.message).toBe("Invalid request");
  });
});
