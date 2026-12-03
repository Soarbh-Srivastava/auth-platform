import { createAuthRoutes } from "../modules/auth/presentation/auth.routes";

import { createMongooseUserRepository } from "../modules/auth/infrastructure/persistence/mongoose/repositories/mongoose-user.repository.js";

import { createResendEmailProvider } from "../modules/auth/infrastructure/email/resend-email.provider.js";

import { hashPassword } from "../modules/auth/application/services/password.service.js";

import { createRegisterUser } from "../modules/auth/application/use-cases/register-user.js";

import { createGetUserByEmail } from "../modules/auth/application/use-cases/get-user-by-email.js";

export const createModules = () => {
  const userRepository = createMongooseUserRepository();

  const emailProvider = createResendEmailProvider();

  const registerUser = createRegisterUser({
    userRepository,
    hashPassword,
  });

  const getUserByEmail = createGetUserByEmail(userRepository);

  const authRouter = createAuthRoutes();

  return {
    authRouter,

    auth: {
      userRepository,
      emailProvider,
      registerUser,
      getUserByEmail,
    },
  };
};
