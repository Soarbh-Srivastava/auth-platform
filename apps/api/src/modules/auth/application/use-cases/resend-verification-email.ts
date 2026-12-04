import type { UserRepository } from "../../domain/repositories/user.repository.js";
import type { VerificationTokenRepository } from "../../domain/repositories/verification-token.repository.js";
import type { EmailProvider } from "../ports/email-provider.js";
import { generateVerificationToken } from "../services/verification-token.service.js";
import { createVerificationEmailTemplate } from "../templates/verification-email.template.js";

type ResendVerificationDependencies = {
  userRepository: UserRepository;
  verificationTokenRepository: VerificationTokenRepository;
  emailProvider: EmailProvider;
  apiUrl: string;
};

export const createResendVerificationEmail = (
  dependencies: ResendVerificationDependencies,
) => {
  return async (email: string): Promise<void> => {
    const user = await dependencies.userRepository.findByEmail(email);

    // Do not reveal whether an account exists or is already verified.
    if (!user || user.isEmailVerified) {
      return;
    }

    const generated = generateVerificationToken();

    await dependencies.verificationTokenRepository.deleteByUserId(user.id);

    await dependencies.verificationTokenRepository.create({
      userId: user.id,
      tokenHash: generated.tokenHash,
      expiresAt: generated.expiresAt,
    });

    const verificationUrl = new URL(
      "/api/auth/verify-email",
      dependencies.apiUrl,
    );

    verificationUrl.searchParams.set("token", generated.token);

    const emailContent = createVerificationEmailTemplate({
      name: user.name,
      verificationUrl: verificationUrl.toString(),
    });

    await dependencies.emailProvider.sendEmail({
      to: user.email,
      ...emailContent,
    });
  };
};
