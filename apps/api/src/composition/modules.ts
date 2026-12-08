import { createAuthRouter } from "../modules/auth/presentation/auth.routes.js";
import { createRequireAuthMiddleware } from "../modules/auth/presentation/middleware/require-auth.middleware.js";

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

import { createMongooseLoginOtpRepository } from "../modules/auth/infrastructure/persistence/mongoose/repositories/login-otp.repository.js";

import { createMongooseSessionRepository } from "../modules/auth/infrastructure/persistence/mongoose/repositories/session.repository.js";

import { createLoginOtpService } from "../modules/auth/application/services/login-otp.service.js";

import { createAccessTokenService } from "../modules/auth/application/services/access-token.service.js";

import { createRefreshTokenService } from "../modules/auth/application/services/refresh-token.service.js";

import { createRequestLoginOtp } from "../modules/auth/application/use-cases/request-login-otp.use-case.js";

import { createVerifyLoginOtp } from "../modules/auth/application/use-cases/verify-login-otp.use-case.js";

import { createCompleteLoginUseCase } from "../modules/auth/application/use-cases/complete-login.use-case.js";

import { createRefreshSessionUseCase } from "../modules/auth/application/use-cases/refresh-session.use-case.js";

import { createLogoutUseCase } from "../modules/auth/application/use-cases/logout.use-case.js";

import { createLogoutAllUseCase } from "../modules/auth/application/use-cases/logout-all.use-case.js";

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
    clientUrl: env.CLIENT_URL,
  });

  const verifyEmail = createVerifyEmail({
    userRepository,
    verificationTokenRepository,
  });

  const resendVerificationEmail = createResendVerificationEmail({
    userRepository,
    verificationTokenRepository,
    emailProvider,
    clientUrl: env.CLIENT_URL,
  });

  const loginOtpRepository = createMongooseLoginOtpRepository();

  const sessionRepository = createMongooseSessionRepository();

  const loginOtpService = createLoginOtpService({
    hashSecret: env.OTP_HASH_SECRET,
  });

  const accessTokenService = createAccessTokenService({
    secret: env.ACCESS_TOKEN_SECRET,
    issuer: env.API_URL,
    audience: env.API_URL,
  });

  const refreshTokenService = createRefreshTokenService();

  const requestLoginOtp = createRequestLoginOtp({
    userRepository,
    loginOtpRepository,
    loginOtpService,
    emailProvider,
  });

  const verifyLoginOtp = createVerifyLoginOtp({
    userRepository,
    loginOtpRepository,
    loginOtpService,
  });

  const completeLogin = createCompleteLoginUseCase({
    sessionRepository,
    accessTokenService,
    refreshTokenService,
  });

  const refreshSession = createRefreshSessionUseCase({
    sessionRepository,
    accessTokenService,
    refreshTokenService,
  });

  const logout = createLogoutUseCase({ sessionRepository });

  const logoutAll = createLogoutAllUseCase({ sessionRepository });

  const requireAuth = createRequireAuthMiddleware({
    sessionRepository,
    accessTokenService,
  });

  const authRouter = createAuthRouter({
    getUserById: userRepository.findById,
    registerUserWithVerification,
    verifyEmail,
    resendVerificationEmail,
    requestLoginOtp,
    verifyLoginOtp,
    completeLogin,
    refreshSession,
    logout,
    logoutAll,
    requireAuth,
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
      loginOtpRepository,
      sessionRepository,
      loginOtpService,
      accessTokenService,
      refreshTokenService,
      requestLoginOtp,
      verifyLoginOtp,
      completeLogin,
      refreshSession,
      logout,
      logoutAll,
      requireAuth,
    },
  };
};
