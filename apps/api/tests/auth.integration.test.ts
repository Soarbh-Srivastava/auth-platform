import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";

import type { User } from "../src/modules/auth/domain/entities/user.entity.js";
import { createUser } from "../src/modules/auth/domain/entities/user.entity.js";
import type { LoginOtp } from "../src/modules/auth/domain/entities/login-otp.entity.js";
import type { Session } from "../src/modules/auth/domain/entities/session.entity.js";
import type { CreateVerificationTokenData } from "../src/modules/auth/domain/entities/verification-token.entity.js";
import type { UserRepository } from "../src/modules/auth/domain/repositories/user.repository.js";
import type { LoginOtpRepository } from "../src/modules/auth/domain/repositories/login-otp.repository.js";
import type { SessionRepository } from "../src/modules/auth/domain/repositories/session.repository.js";
import type { VerificationTokenRepository } from "../src/modules/auth/domain/repositories/verification-token.repository.js";
import type {
  EmailProvider,
  SendEmailInput,
} from "../src/modules/auth/application/ports/email-provider.js";
import { createAccessTokenService } from "../src/modules/auth/application/services/access-token.service.js";
import { createLoginOtpService } from "../src/modules/auth/application/services/login-otp.service.js";
import { createRefreshTokenService } from "../src/modules/auth/application/services/refresh-token.service.js";
import { generateVerificationToken } from "../src/modules/auth/application/services/verification-token.service.js";
import { hashPassword } from "../src/modules/auth/application/services/password.service.js";
import { createCompleteLoginUseCase } from "../src/modules/auth/application/use-cases/complete-login.use-case.js";
import { createLogoutAllUseCase } from "../src/modules/auth/application/use-cases/logout-all.use-case.js";
import { createLogoutUseCase } from "../src/modules/auth/application/use-cases/logout.use-case.js";
import { createRefreshSessionUseCase } from "../src/modules/auth/application/use-cases/refresh-session.use-case.js";
import { createRegisterUser } from "../src/modules/auth/application/use-cases/register-user.js";
import { createRegisterUserWithVerification } from "../src/modules/auth/application/use-cases/register-user-with-verification.js";
import { createRequestLoginOtp } from "../src/modules/auth/application/use-cases/request-login-otp.use-case.js";
import { createResendVerificationEmail } from "../src/modules/auth/application/use-cases/resend-verification-email.js";
import { createVerifyEmail } from "../src/modules/auth/application/use-cases/verify-email.js";
import { createVerifyLoginOtp } from "../src/modules/auth/application/use-cases/verify-login-otp.use-case.js";
import { createRequireAuthMiddleware } from "../src/modules/auth/presentation/middleware/require-auth.middleware.js";
import { createAuthRouter } from "../src/modules/auth/presentation/auth.routes.js";
import { createApp } from "../src/app.js";

const apiUrl = "http://127.0.0.1:3000";
const accessTokenSecret = "integration-test-access-token-secret-32-chars";
const otpHashSecret = "integration-test-otp-hash-secret-32-chars";

const createInMemoryRepositories = () => {
  const usersById = new Map<string, User>();
  const usersByEmail = new Map<string, User>();
  const verificationTokens = new Map<string, CreateVerificationTokenData>();
  const loginOtps = new Map<string, LoginOtp>();
  const sessions = new Map<string, Session>();
  let nextUserId = 1;
  let nextOtpId = 1;
  let nextSessionId = 1;

  const userRepository: UserRepository = {
    findByEmail: async (email) => usersByEmail.get(email) ?? null,
    findById: async (id) => usersById.get(id) ?? null,
    create: async (data) => {
      const id = nextUserId.toString(16).padStart(24, "0");
      nextUserId += 1;
      const user = createUser(data, id);
      usersById.set(user.id, user);
      usersByEmail.set(user.email, user);
      return user;
    },
    existsByEmail: async (email) => usersByEmail.has(email),
    markEmailVerified: async (id) => {
      const user = usersById.get(id);
      if (!user) return false;

      const verifiedUser = {
        ...user,
        isEmailVerified: true,
        updatedAt: new Date(),
      };
      usersById.set(id, verifiedUser);
      usersByEmail.set(verifiedUser.email, verifiedUser);
      return true;
    },
  };

  const verificationTokenRepository: VerificationTokenRepository = {
    create: async (input) => {
      verificationTokens.set(input.userId, input);
    },
    consumeValidToken: async (tokenHash, now = new Date()) => {
      for (const [userId, token] of verificationTokens) {
        if (token.tokenHash === tokenHash && token.expiresAt > now) {
          verificationTokens.delete(userId);
          return { userId };
        }
      }
      return null;
    },
    deleteByUserId: async (userId) => {
      verificationTokens.delete(userId);
    },
  };

  const loginOtpRepository: LoginOtpRepository = {
    create: async (input) => {
      loginOtps.set(input.userId, {
        ...input,
        id: `otp-${nextOtpId}`,
        attempts: 0,
        createdAt: new Date(),
      });
      nextOtpId += 1;
    },
    findByUserId: async (userId) => loginOtps.get(userId) ?? null,
    incrementAttemptsIfAllowed: async (userId, maxAttempts, now) => {
      const otp = loginOtps.get(userId);
      if (!otp || otp.expiresAt <= now || otp.attempts >= maxAttempts) {
        return null;
      }

      const attempts = otp.attempts + 1;
      loginOtps.set(userId, { ...otp, attempts });
      return attempts;
    },
    consumeById: async (id) => {
      for (const [userId, otp] of loginOtps) {
        if (otp.id === id) {
          loginOtps.delete(userId);
          return true;
        }
      }
      return false;
    },
    consumeIfValid: async (id, otpHash, now, maxAttempts) => {
      for (const [userId, otp] of loginOtps) {
        if (
          otp.id === id &&
          otp.otpHash === otpHash &&
          otp.expiresAt > now &&
          otp.attempts <= maxAttempts
        ) {
          loginOtps.delete(userId);
          return true;
        }
      }
      return false;
    },
    deleteByUserId: async (userId) => {
      loginOtps.delete(userId);
    },
  };

  const sessionRepository: SessionRepository = {
    create: async (input) => {
      const now = new Date();
      const session: Session = {
        ...input,
        id: `session-${nextSessionId}`,
        previousRefreshTokenHashes: [],
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      nextSessionId += 1;
      sessions.set(session.id, session);
      return session;
    },
    findById: async (id) => sessions.get(id) ?? null,
    findByCurrentRefreshTokenHash: async (hash) =>
      [...sessions.values()].find(
        (session) => session.refreshTokenHash === hash,
      ) ?? null,
    findByPreviousRefreshTokenHash: async (hash) =>
      [...sessions.values()].find((session) =>
        session.previousRefreshTokenHashes.includes(hash),
      ) ?? null,
    rotateRefreshToken: async ({
      sessionId,
      currentTokenHash,
      newTokenHash,
      now,
    }) => {
      const session = sessions.get(sessionId);
      if (
        !session ||
        session.refreshTokenHash !== currentTokenHash ||
        session.revokedAt !== null ||
        session.expiresAt <= now
      ) {
        return false;
      }

      sessions.set(sessionId, {
        ...session,
        refreshTokenHash: newTokenHash,
        previousRefreshTokenHashes: [
          ...session.previousRefreshTokenHashes,
          currentTokenHash,
        ],
        updatedAt: now,
      });
      return true;
    },
    revokeById: async (id, now) => {
      const session = sessions.get(id);
      if (!session || session.revokedAt !== null) return false;

      sessions.set(id, { ...session, revokedAt: now, updatedAt: now });
      return true;
    },
    revokeAllByUserId: async (userId, now) => {
      for (const [id, session] of sessions) {
        if (session.userId === userId && session.revokedAt === null) {
          sessions.set(id, { ...session, revokedAt: now, updatedAt: now });
        }
      }
    },
  };

  return {
    userRepository,
    verificationTokenRepository,
    loginOtpRepository,
    sessionRepository,
  };
};

const createTestApp = () => {
  const repositories = createInMemoryRepositories();
  const sentEmails: SendEmailInput[] = [];
  const emailProvider: EmailProvider = {
    sendEmail: async (email) => {
      sentEmails.push(email);
    },
  };

  const loginOtpService = createLoginOtpService({ hashSecret: otpHashSecret });
  const accessTokenService = createAccessTokenService({
    secret: accessTokenSecret,
    issuer: apiUrl,
    audience: apiUrl,
  });
  const refreshTokenService = createRefreshTokenService();
  const registerUser = createRegisterUser({
    userRepository: repositories.userRepository,
    hashPassword,
  });

  const authRouter = createAuthRouter({
    getUserById: repositories.userRepository.findById,
    registerUserWithVerification: createRegisterUserWithVerification({
      registerUser,
      verificationTokenRepository: repositories.verificationTokenRepository,
      emailProvider,
      generateVerificationToken,
      clientUrl: "http://127.0.0.1:5173",
    }),
    verifyEmail: createVerifyEmail({
      userRepository: repositories.userRepository,
      verificationTokenRepository: repositories.verificationTokenRepository,
    }),
    resendVerificationEmail: createResendVerificationEmail({
      userRepository: repositories.userRepository,
      verificationTokenRepository: repositories.verificationTokenRepository,
      emailProvider,
      clientUrl: "http://127.0.0.1:5173",
    }),
    requestLoginOtp: createRequestLoginOtp({
      userRepository: repositories.userRepository,
      loginOtpRepository: repositories.loginOtpRepository,
      loginOtpService,
      emailProvider,
    }),
    verifyLoginOtp: createVerifyLoginOtp({
      userRepository: repositories.userRepository,
      loginOtpRepository: repositories.loginOtpRepository,
      loginOtpService,
    }),
    completeLogin: createCompleteLoginUseCase({
      sessionRepository: repositories.sessionRepository,
      accessTokenService,
      refreshTokenService,
    }),
    refreshSession: createRefreshSessionUseCase({
      sessionRepository: repositories.sessionRepository,
      accessTokenService,
      refreshTokenService,
    }),
    logout: createLogoutUseCase({
      sessionRepository: repositories.sessionRepository,
    }),
    logoutAll: createLogoutAllUseCase({
      sessionRepository: repositories.sessionRepository,
    }),
    requireAuth: createRequireAuthMiddleware({
      sessionRepository: repositories.sessionRepository,
      accessTokenService,
    }),
  });

  return { app: createApp(authRouter), sentEmails };
};

const latestVerificationToken = (emails: SendEmailInput[]): string => {
  const text = emails.at(-1)?.text;
  const token = text?.match(
    /\/verify-email\?token=([a-f0-9]{64})/i,
  )?.[1];
  if (!token) throw new Error("Verification email did not contain a token");
  return token;
};

const latestOtp = (emails: SendEmailInput[]): string => {
  const text = emails.at(-1)?.text;
  const otp = text?.match(/Your login verification OTP is: (\d{6})/)?.[1];
  if (!otp) throw new Error("Login email did not contain an OTP");
  return otp;
};

const getCookie = (
  headers: string | string[] | undefined,
  name: "access_token" | "refresh_token",
): string => {
  const cookieHeaders = Array.isArray(headers)
    ? headers
    : headers
      ? [headers]
      : [];
  const cookie = cookieHeaders.find((header) =>
    header.startsWith(`${name}=`),
  );
  if (!cookie) throw new Error(`Response did not set ${name}`);
  return cookie.split(";")[0]!;
};

describe("auth API integration", () => {
  let server: ReturnType<ReturnType<typeof createApp>["listen"]> | undefined;
  let sentEmails: SendEmailInput[] = [];

  beforeAll(async () => {
    const testApi = createTestApp();
    sentEmails = testApi.sentEmails;
    const runningServer = testApi.app.listen(0, "127.0.0.1");
    server = runningServer;
    await new Promise<void>((resolve) =>
      runningServer.once("listening", resolve),
    );
  });

  afterAll(async () => {
    const runningServer = server;
    if (!runningServer) return;
    await new Promise<void>((resolve, reject) => {
      runningServer.close((error) => (error ? reject(error) : resolve()));
    });
  });

  it("runs registration through login, refresh, protected logout, and revocation", async () => {
    const runningServer = server;
    if (!runningServer) throw new Error("Test API server did not start");
    const api = request(runningServer);

    const unauthenticatedLogout = await api.post("/api/auth/logout");
    expect(unauthenticatedLogout.status).toBe(401);
    expect(unauthenticatedLogout.body.error.code).toBe("UNAUTHENTICATED");

    const unauthenticatedLogoutAll = await api.post("/api/auth/logout-all");
    expect(unauthenticatedLogoutAll.status).toBe(401);
    expect(unauthenticatedLogoutAll.body.error.code).toBe("UNAUTHENTICATED");

    const unauthenticatedMe = await api.get("/api/auth/me");
    expect(unauthenticatedMe.status).toBe(401);
    expect(unauthenticatedMe.body.error.code).toBe("UNAUTHENTICATED");

    const missingRefreshToken = await api.post("/api/auth/refresh");
    expect(missingRefreshToken.status).toBe(401);

    const registration = await api.post("/api/auth/register").send({
      name: "Integration User",
      email: "integration@example.com",
      password: "A-strong-password-123",
    });
    expect(registration.status).toBe(201);
    const userId = registration.body.data.user.id as string;
    const firstVerificationToken = latestVerificationToken(sentEmails);

    const unverifiedLogin = await api.post("/api/auth/login").send({
      email: "integration@example.com",
      password: "A-strong-password-123",
    });
    expect(unverifiedLogin.status).toBe(403);
    expect(unverifiedLogin.body.error.code).toBe("EMAIL_NOT_VERIFIED");

    const resend = await api
      .post("/api/auth/resend-verification")
      .send({ email: "integration@example.com" });
    expect(resend.status).toBe(200);
    const verificationToken = latestVerificationToken(sentEmails);

    const staleVerification = await api.get(
      `/api/auth/verify-email?token=${firstVerificationToken}`,
    );
    expect(staleVerification.status).toBe(400);

    const verification = await api.get(
      `/api/auth/verify-email?token=${verificationToken}`,
    );
    expect(verification.status).toBe(200);

    const login = async () => {
      const otpRequest = await api.post("/api/auth/login").send({
        email: "integration@example.com",
        password: "A-strong-password-123",
      });
      expect(otpRequest.status).toBe(200);
      expect(otpRequest.body.data.userId).toBe(userId);

      const otpVerification = await api
        .post("/api/auth/verify-login-otp")
        .send({ userId, otp: latestOtp(sentEmails) });
      expect(otpVerification.status).toBe(200);

      return {
        accessCookie: getCookie(
          otpVerification.headers["set-cookie"],
          "access_token",
        ),
        refreshCookie: getCookie(
          otpVerification.headers["set-cookie"],
          "refresh_token",
        ),
      };
    };

    const firstSession = await login();
    const currentUser = await api
      .get("/api/auth/me")
      .set("Cookie", firstSession.accessCookie);
    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user).toEqual({
      id: userId,
      name: "Integration User",
      email: "integration@example.com",
      isEmailVerified: true,
    });

    const refreshed = await api
      .post("/api/auth/refresh")
      .set("Cookie", firstSession.refreshCookie);
    expect(refreshed.status).toBe(200);
    const refreshedAccessCookie = getCookie(
      refreshed.headers["set-cookie"],
      "access_token",
    );
    const refreshedRefreshCookie = getCookie(
      refreshed.headers["set-cookie"],
      "refresh_token",
    );
    expect(refreshedRefreshCookie).not.toBe(firstSession.refreshCookie);

    const logout = await api
      .post("/api/auth/logout")
      .set("Cookie", refreshedAccessCookie);
    expect(logout.status).toBe(200);

    const revokedSession = await api
      .post("/api/auth/logout-all")
      .set("Cookie", refreshedAccessCookie);
    expect(revokedSession.status).toBe(401);
    expect(revokedSession.body.error.code).toBe("INVALID_SESSION");

    const secondSession = await login();
    const thirdSession = await login();
    const logoutAll = await api
      .post("/api/auth/logout-all")
      .set("Cookie", thirdSession.accessCookie);
    expect(logoutAll.status).toBe(200);

    const revokedSecondSession = await api
      .post("/api/auth/logout")
      .set("Cookie", secondSession.accessCookie);
    expect(revokedSecondSession.status).toBe(401);
    expect(revokedSecondSession.body.error.code).toBe("INVALID_SESSION");

    const revokedRefresh = await api
      .post("/api/auth/refresh")
      .set("Cookie", secondSession.refreshCookie);
    expect(revokedRefresh.status).toBe(401);
    expect(revokedRefresh.body.error.code).toBe("INVALID_REFRESH_TOKEN");
  });
});
