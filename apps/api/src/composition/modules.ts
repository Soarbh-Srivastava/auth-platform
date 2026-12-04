import { createAuthRouter } from "../modules/auth/presentation/auth.routes.js";

import { createMongooseUserRepository } from "../modules/auth/infrastructure/persistence/mongoose/repositories/mongoose-user.repository.js";

import { createResendEmailProvider } from "../modules/auth/infrastructure/email/resend-email.provider.js";

import { hashPassword } from "../modules/auth/application/services/password.service.js";

import { createRegisterUser } from "../modules/auth/application/use-cases/register-user.js";

import { createGetUserByEmail } from "../modules/auth/application/use-cases/get-user-by-email.js";

import { generateVerificationToken } from "../modules/auth/application/services/verification-token.service.js";

import { createRegisterUserWithVerification } from "../modules/auth/application/use-cases/register-user-with-verification.js";

import { createVerifyEmail } from "../modules/auth/application/use-cases/verify-email.js";

import { createResendVerificationEmail } from "../modules/auth/application/use-cases/resend-verification-email.js";
import { env } from "../config/env.js";
import { createMongooseVerificationTokenRepository } from "../modules/auth/infrastructure/persistence/mongoose/schemas/mongoose-verification-token.repository";

export const createModules = () => {
  const userRepository = createMongooseUserRepository();

  const emailProvider = createResendEmailProvider();

  const registerUser = createRegisterUser({
    userRepository,
    hashPassword,
  });

  const getUserByEmail = createGetUserByEmail(userRepository);

  const verificationTokenRepository =
    createMongooseVerificationTokenRepository();

  const registerUserWithVerification = createRegisterUserWithVerification({
    registerUser,
    verificationTokenRepository,
    emailProvider,
    generateVerificationToken,
    apiUrl: env.API_URL,
  });

  const verifyEmail = createVerifyEmail({
    userRepository,
    verificationTokenRepository,
  });

  const resendVerificationEmail = createResendVerificationEmail({
    userRepository,
    verificationTokenRepository,
    emailProvider,
    apiUrl: env.API_URL,
  });

  const authRouter = createAuthRouter({
    registerUserWithVerification,
    verifyEmail,
    resendVerificationEmail,
  });
  return {
    authRouter,
    auth: {
      userRepository,
      emailProvider,
      registerUser,
      getUserByEmail,
      verificationTokenRepository,
      registerUserWithVerification,
      verifyEmail,
      resendVerificationEmail,
    },
  };
};
