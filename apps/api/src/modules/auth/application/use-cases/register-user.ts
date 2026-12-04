import type { RegisterInput } from "@auth-platform/contracts";

import type { UserRepository } from "../../domain/repositories/user.repository.js";

import { createAppError } from "../../../../shared/errors/app-error.js";

import type { User } from "../../domain/entities/user.entity.js";

export type RegisterUserInput = RegisterInput;

type RegisterUserDependencies = {
  userRepository: UserRepository;
  hashPassword: (password: string) => Promise<string>;
};

export const createRegisterUser = (dependencies: RegisterUserDependencies) => {
  return async (input: RegisterUserInput): Promise<User> => {
    const normalizedEmail = input.email.trim().toLowerCase();

    const existingUser =
      await dependencies.userRepository.existsByEmail(normalizedEmail);

    if (existingUser) {
      throw createAppError(
        409,
        "USER_ALREADY_EXISTS",
        "An account with this email already exists",
      );
    }

    const passwordHash = await dependencies.hashPassword(input.password);

    return dependencies.userRepository.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
    });
  };
};
