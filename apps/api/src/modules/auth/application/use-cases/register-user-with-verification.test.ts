import { describe, expect, it, vi } from "vitest";
import { createRegisterUserWithVerification } from "./register-user-with-verification.js";

describe("registerUserWithVerification", () => {
  it("creates a user, stores a token hash and sends an email", async () => {
    const user = {
      id: "user-123",
      name: "Test User",
      email: "test@example.com",
      passwordHash: "hashed-password",
      isEmailVerified: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const registerUser = vi.fn().mockResolvedValue(user);
    const create = vi.fn().mockResolvedValue(undefined);
    const deleteByUserId = vi.fn().mockResolvedValue(undefined);
    const sendEmail = vi.fn().mockResolvedValue(undefined);

    const generatedToken = {
      token: "a".repeat(64),
      tokenHash: "hashed-token",
      expiresAt: new Date("2026-12-04T12:00:00.000Z"),
    };

    const generateVerificationToken = vi.fn().mockReturnValue(generatedToken);

    const register = createRegisterUserWithVerification({
      registerUser,
      verificationTokenRepository: {
        create,
        deleteByUserId,
        consumeValidToken: vi.fn(),
      },
      emailProvider: { sendEmail },
      generateVerificationToken,
      apiUrl: "http://localhost:4000",
    });

    const result = await register({
      name: "Test User",
      email: "test@example.com",
      password: "StrongPassword123!",
    });

    expect(result).toEqual(user);
    expect(registerUser).toHaveBeenCalledOnce();

    expect(deleteByUserId).toHaveBeenCalledWith("user-123");

    expect(create).toHaveBeenCalledWith({
      userId: "user-123",
      tokenHash: "hashed-token",
      expiresAt: generatedToken.expiresAt,
    });

    expect(sendEmail).toHaveBeenCalledOnce();

    if (!sendEmail.mock.calls[0]) throw new Error("Email not sent");
    const email = sendEmail.mock.calls[0][0];

    expect(email.to).toBe("test@example.com");
    expect(email.html).toContain(
      "http://localhost:4000/api/auth/verify-email?token=",
    );
    expect(email.html).toContain("a".repeat(64));
  });
});
