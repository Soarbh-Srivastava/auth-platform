import { describe, expect, it, vi } from "vitest";

import { createRegisterUser } from "./register-user.js";

import type { UserRepository } from "../../domain/repositories/user.repository.js";

import type { User } from "../../domain/entities/user.entity.js";

describe("registerUser", () => {
  const mockUser: User = {
    id: "user-123",
    name: "John Doe",
    email: "john@example.com",
    passwordHash: "hashed-password",
    isEmailVerified: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  it("should register a new user", async () => {
    const repository: UserRepository = {
      findByEmail: vi.fn().mockResolvedValue(null),
      findById: vi.fn().mockResolvedValue(null),
      existsByEmail: vi.fn().mockResolvedValue(false),
      markEmailVerified: vi.fn().mockResolvedValue(false),
      create: vi.fn().mockResolvedValue(mockUser),
    };

    const hashPassword = vi.fn().mockResolvedValue("hashed-password");

    const registerUser = createRegisterUser({
      userRepository: repository,
      hashPassword,
    });

    const result = await registerUser({
      name: "John Doe",
      email: "JOHN@EXAMPLE.COM",
      password: "StrongPassword123!",
    });

    expect(result.email).toBe("john@example.com");

    expect(hashPassword).toHaveBeenCalledWith("StrongPassword123!");

    expect(repository.create).toHaveBeenCalledWith({
      name: "John Doe",
      email: "john@example.com",
      passwordHash: "hashed-password",
    });
  });

  it("should reject an existing email", async () => {
    const repository: UserRepository = {
      findByEmail: vi.fn().mockResolvedValue(mockUser),
      findById: vi.fn(),
      existsByEmail: vi.fn().mockResolvedValue(true),
      markEmailVerified: vi.fn(),
      create: vi.fn(),
    };

    const hashPassword = vi.fn();

    const registerUser = createRegisterUser({
      userRepository: repository,
      hashPassword,
    });

    await expect(
      registerUser({
        name: "John Doe",
        email: "john@example.com",
        password: "StrongPassword123!",
      }),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "USER_ALREADY_EXISTS",
    });

    expect(hashPassword).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });
});
