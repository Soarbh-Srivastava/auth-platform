import { describe, expect, it } from "vitest";
import {
  generateVerificationToken,
  hashVerificationToken,
} from "./verification-token.service";

describe("verification token service", () => {
  it("generates a unique 64-character hexadecimal token", () => {
    const first = generateVerificationToken();
    const second = generateVerificationToken();

    expect(first.token).toMatch(/^[a-f0-9]{64}$/);
    expect(second.token).toMatch(/^[a-f0-9]{64}$/);
    expect(first.token).not.toBe(second.token);
  });

  it("stores a hash different from the original token", () => {
    const result = generateVerificationToken();

    expect(result.tokenHash).not.toBe(result.token);
    expect(result.tokenHash).toBe(hashVerificationToken(result.token));
  });

  it("sets expiry to 24 hours after creation", () => {
    const now = new Date("2026-12-03T12:00:00.000Z");
    const result = generateVerificationToken(now);

    expect(result.expiresAt.toISOString()).toBe("2026-12-04T12:00:00.000Z");
  });
});
