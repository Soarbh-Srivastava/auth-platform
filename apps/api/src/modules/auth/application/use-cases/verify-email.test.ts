import { describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { createVerifyEmail } from "./verify-email.js";

describe("verifyEmail", () => {
  it("consumes a valid token and marks the user verified", async () => {
    const token = "a".repeat(64);

    const expectedHash = createHash("sha256").update(token).digest("hex");

    const consumeValidToken = vi.fn().mockResolvedValue({
      userId: "user-123",
    });

    const markEmailVerified = vi.fn().mockResolvedValue(true);

    const verifyEmail = createVerifyEmail({
      userRepository: {
        findByEmail: vi.fn(),
        findById: vi.fn(),
        existsByEmail: vi.fn(),
        create: vi.fn(),
        markEmailVerified,
      },
      verificationTokenRepository: {
        create: vi.fn(),
        deleteByUserId: vi.fn(),
        consumeValidToken,
      },
    });

    await expect(verifyEmail(token)).resolves.toBeUndefined();

    expect(consumeValidToken).toHaveBeenCalledWith(expectedHash);
    expect(markEmailVerified).toHaveBeenCalledWith("user-123");
  });

  it("rejects an invalid token", async () => {
    const consumeValidToken = vi.fn();

    const verifyEmail = createVerifyEmail({
      userRepository: {
        findByEmail: vi.fn(),
        findById: vi.fn(),
        existsByEmail: vi.fn(),
        create: vi.fn(),
        markEmailVerified: vi.fn(),
      },
      verificationTokenRepository: {
        create: vi.fn(),
        deleteByUserId: vi.fn(),
        consumeValidToken,
      },
    });

    await expect(verifyEmail("invalid-token")).rejects.toMatchObject({
      code: "INVALID_VERIFICATION_TOKEN",
      statusCode: 400,
    });

    expect(consumeValidToken).not.toHaveBeenCalled();
  });

  it("rejects an expired, unknown or already-used token", async () => {
    const consumeValidToken = vi.fn().mockResolvedValue(null);

    const verifyEmail = createVerifyEmail({
      userRepository: {
        findByEmail: vi.fn(),
        findById: vi.fn(),
        existsByEmail: vi.fn(),
        create: vi.fn(),
        markEmailVerified: vi.fn(),
      },
      verificationTokenRepository: {
        create: vi.fn(),
        deleteByUserId: vi.fn(),
        consumeValidToken,
      },
    });

    await expect(verifyEmail("a".repeat(64))).rejects.toMatchObject({
      code: "INVALID_VERIFICATION_TOKEN",
      statusCode: 400,
    });
  });
});
