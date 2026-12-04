import type { RegisterInput } from "@auth-platform/contracts";
import type { User } from "../../domain/entities/user.entity.js";
import type { VerificationTokenRepository } from "../../domain/repositories/verification-token.repository.js";
import type { EmailProvider } from "../ports/email-provider.js";
import type { GeneratedVerificationToken } from "../services/verification-token.service.js";
import { createVerificationEmailTemplate } from "../templates/verification-email.template.js";

type RegisterUserInput = RegisterInput;

type RegisterUserWithVerificationDependencies = {
  registerUser: (input: RegisterUserInput) => Promise<User>;
  verificationTokenRepository: VerificationTokenRepository;
  emailProvider: EmailProvider;
  generateVerificationToken: (now?: Date) => GeneratedVerificationToken;
  apiUrl: string;
};

export const createRegisterUserWithVerification = (
  dependencies: RegisterUserWithVerificationDependencies,
) => {
  return async (input: RegisterUserInput): Promise<User> => {
    const user = await dependencies.registerUser(input);

    const verificationToken = dependencies.generateVerificationToken();

    await dependencies.verificationTokenRepository.deleteByUserId(user.id);

    await dependencies.verificationTokenRepository.create({
      userId: user.id,
      tokenHash: verificationToken.tokenHash,
      expiresAt: verificationToken.expiresAt,
    });

    const verificationUrl = new URL(
      "/api/auth/verify-email",
      dependencies.apiUrl,
    );

    verificationUrl.searchParams.set("token", verificationToken.token);

    const email = createVerificationEmailTemplate({
      name: user.name,
      verificationUrl: verificationUrl.toString(),
    });

    await dependencies.emailProvider.sendEmail({
      to: user.email,
      ...email,
    });

    return user;
  };
};
