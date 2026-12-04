import type { UserRepository } from "../../domain/repositories/user.repository";
import type { LoginOtpRepository } from "../../domain/repositories/login-otp.repository";
import type { LoginOtpService } from "../services/login-otp.service";

import { createAppError } from "../../../../shared/errors/app-error";

type VerifyLoginOtpInput = {
  userId: string;
  otp: string;
};

type VerifyLoginOtpDependencies = {
  userRepository: UserRepository;
  loginOtpRepository: LoginOtpRepository;
  loginOtpService: LoginOtpService;
};

export const createVerifyLoginOtp = ({
  userRepository,
  loginOtpRepository,
  loginOtpService,
}: VerifyLoginOtpDependencies) => {
  return async ({ userId, otp }: VerifyLoginOtpInput) => {
    const loginOtp = await loginOtpRepository.findByUserId(userId);

    if (!loginOtp) {
      throw createAppError(
        401,
        "INVALID_LOGIN_OTP",
        "Invalid or expired verification code",
      );
    }

    const now = new Date();

    if (loginOtpService.isExpired(loginOtp.expiresAt, now)) {
      await loginOtpRepository.deleteByUserId(userId);

      throw createAppError(
        401,
        "LOGIN_OTP_EXPIRED",
        "Your verification code has expired",
      );
    }

    if (loginOtp.attempts >= loginOtpService.maxAttempts) {
      await loginOtpRepository.deleteByUserId(userId);

      throw createAppError(
        429,
        "LOGIN_OTP_ATTEMPTS_EXCEEDED",
        "Too many verification attempts. Request a new code.",
      );
    }

    const attempts = await loginOtpRepository.incrementAttemptsIfAllowed(
      userId,
      loginOtpService.maxAttempts,
      now,
    );

    if (attempts === null) {
      throw createAppError(
        401,
        "INVALID_LOGIN_OTP",
        "Invalid or expired verification code",
      );
    }

    const isValid = loginOtpService.verify(otp, loginOtp.otpHash);

    if (!isValid) {
      if (attempts >= loginOtpService.maxAttempts) {
        await loginOtpRepository.deleteByUserId(userId);
      }

      throw createAppError(
        attempts >= loginOtpService.maxAttempts ? 429 : 401,
        attempts >= loginOtpService.maxAttempts
          ? "LOGIN_OTP_ATTEMPTS_EXCEEDED"
          : "INVALID_LOGIN_OTP",
        attempts >= loginOtpService.maxAttempts
          ? "Too many verification attempts. Request a new code."
          : "Invalid or expired verification code",
      );
    }

    const consumed = await loginOtpRepository.consumeIfValid(
      loginOtp.id,
      loginOtp.otpHash,
      now,
      loginOtpService.maxAttempts,
    );

    if (!consumed) {
      throw createAppError(
        401,
        "INVALID_LOGIN_OTP",
        "Invalid or expired verification code",
      );
    }

    const user = await userRepository.findById(userId);

    if (!user || !user.isEmailVerified) {
      throw createAppError(
        401,
        "INVALID_LOGIN_OTP",
        "Authentication could not be completed",
      );
    }

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isEmailVerified: user.isEmailVerified,
      },
    };
  };
};
