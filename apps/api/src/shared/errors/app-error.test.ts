import { describe, expect, it } from "vitest";

import { createAppError, isAppError } from "./app-error.js";

describe("AppError", () => {
  it("should create a valid application error", () => {
    const error = createAppError(400, "VALIDATION_ERROR", "Invalid request");

    expect(error.statusCode).toBe(400);
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(isAppError(error)).toBe(true);
  });

  it("should reject an ordinary error", () => {
    expect(isAppError(new Error("Something failed"))).toBe(false);
  });
});
