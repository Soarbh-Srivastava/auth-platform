import { createAppError } from "../../../../shared/errors/app-error.js";
import type { UserRepository } from "../../domain/repositories/user.repository.js";
import type { VerificationTokenRepository } from "../../domain/repositories/verification-token.repository.js";
import { hashVerificationToken } from "../services/verification-token.service.js";

type VerifyEmailDependencies = {
  userRepository: UserRepository;
  verificationTokenRepository: VerificationTokenRepository;
};

export const createVerifyEmail = (dependencies: VerifyEmailDependencies) => {
  return async (token: string): Promise<void> => {
    if (!token || !/^[a-f0-9]{64}$/i.test(token)) {
      throw createAppError(
        400,
        "INVALID_VERIFICATION_TOKEN",
        "The verification link is invalid or has expired.",
      );
    }

    const tokenHash = hashVerificationToken(token);

    const consumedToken =
      await dependencies.verificationTokenRepository.consumeValidToken(
        tokenHash,
      );

    if (!consumedToken) {
      throw createAppError(
        400,
        "INVALID_VERIFICATION_TOKEN",
        "The verification link is invalid or has expired.",
      );
    }

    const updated = await dependencies.userRepository.markEmailVerified(
      consumedToken.userId,
    );

    if (!updated) {
      throw createAppError(
        404,
        "USER_NOT_FOUND",
        "The account associated with this verification link was not found.",
      );
    }
  };
};
