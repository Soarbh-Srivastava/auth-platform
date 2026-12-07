import type { UserRepository } from "../../domain/repositories/user.repository";
import type { LoginOtpRepository } from "../../domain/repositories/login-otp.repository";
import type { EmailProvider } from "../ports/email-provider.js";

import { verifyPassword } from "../services/password.service";
import { createLoginOtpEmailTemplate } from "../templates/login-otp-email.template";
import type { LoginOtpService } from "../services/login-otp.service";

import { createAppError } from "../../../../shared/errors/app-error";

type RequestLoginOtpInput = {
  email: string;
  password: string;
};

type RequestLoginOtpDependencies = {
  userRepository: UserRepository;
  loginOtpRepository: LoginOtpRepository;
  emailProvider: EmailProvider;
  loginOtpService: LoginOtpService;
};

export const createRequestLoginOtp = ({
  userRepository,
  loginOtpRepository,
  emailProvider,
  loginOtpService,
}: RequestLoginOtpDependencies) => {
  return async ({ email, password }: RequestLoginOtpInput) => {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await userRepository.findByEmail(normalizedEmail);

    if (!user) {
      throw createAppError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password",
      );
    }

    const passwordIsValid = await verifyPassword(user.passwordHash, password);

    if (!passwordIsValid) {
      throw createAppError(
        401,
        "INVALID_CREDENTIALS",
        "Invalid email or password",
      );
    }

    if (!user.isEmailVerified) {
      throw createAppError(
        403,
        "EMAIL_NOT_VERIFIED",
        "Please verify your email before logging in",
      );
    }

    const otp = loginOtpService.generate();
    const otpHash = loginOtpService.hash(otp);
    const expiresAt = loginOtpService.getExpiry();

    await loginOtpRepository.deleteByUserId(user.id);

    await loginOtpRepository.create({
      userId: user.id,
      otpHash,
      expiresAt,
    });

    const template = createLoginOtpEmailTemplate({
      name: user.name,
      otp,
      expiresInMinutes: 5,
    });

    try {
      await emailProvider.sendEmail({
        to: user.email,
        subject: template.subject,
        html: template.html,
        text: template.text,
      });
    } catch (error) {
      await loginOtpRepository.deleteByUserId(user.id);
      throw error;
    }

    return {
      message: "Login verification code sent",
      userId: user.id,
    };
  };
};
