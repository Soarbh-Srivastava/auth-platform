import type { Request, Response, NextFunction } from "express";
import type { RegisterInput } from "@auth-platform/contracts";

import { setAuthCookies, clearAuthCookies } from "./utils/auth-cookies.js";
import { createAppError } from "../../../shared/errors/app-error.js";

type AuthControllerDependencies = {
  getUserById: (userId: string) => Promise<{
    id: string;
    name: string;
    email: string;
    isEmailVerified: boolean;
  } | null>;

  registerUserWithVerification: (input: RegisterInput) => Promise<{
    id: string;
    name: string;
    email: string;
    isEmailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
  }>;

  verifyEmail: (token: string) => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<void>;

  requestLoginOtp: (input: {
    email: string;
    password: string;
  }) => Promise<{ message: string; userId: string }>;

  verifyLoginOtp: (input: { userId: string; otp: string }) => Promise<{
    user: {
      id: string;
      name: string;
      email: string;
      isEmailVerified: boolean;
    };
  }>;

  completeLogin: (input: { userId: string }) => Promise<{
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    expiresAt: Date;
  }>;

  refreshSession: (input: { refreshToken: string }) => Promise<{
    accessToken: string;
    refreshToken: string;
    sessionId: string;
    expiresAt: Date;
  }>;

  logout: (input: { sessionId: string }) => Promise<void>;
  logoutAll: (input: { userId: string }) => Promise<void>;
};

export const createAuthController = (
  dependencies: AuthControllerDependencies,
) => ({
  me: async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as { userId: string } | undefined;

      if (!auth) {
        return next(
          createAppError(401, "UNAUTHENTICATED", "Authentication required"),
        );
      }

      const user = await dependencies.getUserById(auth.userId);

      if (!user) {
        return next(createAppError(404, "USER_NOT_FOUND", "User not found"));
      }

      res.status(200).json({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            isEmailVerified: user.isEmailVerified,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },

  register: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const user = await dependencies.registerUserWithVerification(req.body);

      res.status(201).json({
        success: true,
        message: "Account created. Please verify your email.",
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            isEmailVerified: user.isEmailVerified,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  },

  verifyEmail: async (req: Request, res: Response, next: NextFunction) => {
    try {
      await dependencies.verifyEmail(req.query.token as string);

      res.status(200).json({
        success: true,
        message: "Email verified successfully.",
      });
    } catch (error) {
      next(error);
    }
  },

  resendVerification: async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      await dependencies.resendVerificationEmail(req.body.email);

      res.status(200).json({
        success: true,
        message:
          "If the account requires verification, a verification email will be sent.",
      });
    } catch (error) {
      next(error);
    }
  },

  login: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await dependencies.requestLoginOtp(req.body);

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          userId: result.userId,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  verifyLoginOtp: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { user } = await dependencies.verifyLoginOtp(req.body);

      const tokens = await dependencies.completeLogin({
        userId: user.id,
      });

      setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

      res.status(200).json({
        success: true,
        message: "Login successful.",
        data: {
          user,
          sessionExpiresAt: tokens.expiresAt,
        },
      });
    } catch (error) {
      next(error);
    }
  },

  refresh: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const refreshToken = req.cookies?.refresh_token;

      if (typeof refreshToken !== "string" || !refreshToken) {
        clearAuthCookies(res);

        return res.status(401).json({
          success: false,
          message: "Refresh token required.",
        });
      }

      const tokens = await dependencies.refreshSession({ refreshToken });

      setAuthCookies(res, tokens.accessToken, tokens.refreshToken);

      res.status(200).json({
        success: true,
        message: "Session refreshed.",
      });
    } catch (error) {
      clearAuthCookies(res);
      next(error);
    }
  },

  logout: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as
        { userId: string; sessionId: string } | undefined;

      if (auth) {
        await dependencies.logout({ sessionId: auth.sessionId });
      }

      clearAuthCookies(res);

      res.status(200).json({
        success: true,
        message: "Logged out successfully.",
      });
    } catch (error) {
      next(error);
    }
  },

  logoutAll: async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as
        { userId: string; sessionId: string } | undefined;

      if (!auth) {
        return res.status(401).json({
          success: false,
          message: "Authentication required.",
        });
      }

      await dependencies.logoutAll({ userId: auth.userId });

      clearAuthCookies(res);

      res.status(200).json({
        success: true,
        message: "Logged out from all devices.",
      });
    } catch (error) {
      next(error);
    }
  },
});
