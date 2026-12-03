import type { User } from "../../domain/entities/user.entity.js";
import type { VerificationTokenRepository } from "../../domain/repositories/verification-token.repository.js";
import type { EmailProvider } from "../ports/email-provider.js";
import type { GeneratedVerificationToken } from "../services/verification-token.service.js";

type RegisterUserInput = {
  name: string;
  email: string;
  password: string;
};

type RegisterUserWithVerificationDependencies = {
  registerUser: (input: RegisterUserInput) => Promise<User>;
  verificationTokenRepository: VerificationTokenRepository;
  emailProvider: EmailProvider;
  generateVerificationToken: (now?: Date) => GeneratedVerificationToken;
  appUrl: string;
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

    const verificationUrl = new URL("/verify-email", dependencies.appUrl);

    verificationUrl.searchParams.set("token", verificationToken.token);

    await dependencies.emailProvider.sendEmail({
      to: user.email,
      subject: "Verify your email address",
      html: `
        <h2>Verify your email address</h2>
        <p>Hello ${escapeHtml(user.name)},</p>
        <p>Click the button below to verify your email address.</p>
        <p>
          <a href="${verificationUrl.toString()}">
            Verify email
          </a>
        </p>
        <p>This link expires in 24 hours.</p>
        <p>If you did not create this account, you can ignore this email.</p>
      `,
      text: [
        `Hello ${user.name},`,
        "Verify your email address using this link:",
        verificationUrl.toString(),
        "This link expires in 24 hours.",
      ].join("\n"),
    });

    return user;
  };
};

const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
