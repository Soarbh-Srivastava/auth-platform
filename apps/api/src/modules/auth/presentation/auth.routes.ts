import { Router } from "express";

import {
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
  loginSchema,
  verifyLoginOtpSchema,
} from "@auth-platform/contracts";

import { createAuthController } from "./auth.controller.js";
import { validateRequest } from "../../../shared/middleware/validate-request.js";
import { createRequireAuthMiddleware } from "./middleware/require-auth.middleware.js";

type AuthRouteDependencies = {
  getUserById: Parameters<typeof createAuthController>[0]["getUserById"];

  registerUserWithVerification: Parameters<
    typeof createAuthController
  >[0]["registerUserWithVerification"];
  verifyEmail: Parameters<typeof createAuthController>[0]["verifyEmail"];
  resendVerificationEmail: Parameters<
    typeof createAuthController
  >[0]["resendVerificationEmail"];

  requestLoginOtp: Parameters<
    typeof createAuthController
  >[0]["requestLoginOtp"];
  verifyLoginOtp: Parameters<typeof createAuthController>[0]["verifyLoginOtp"];
  completeLogin: Parameters<typeof createAuthController>[0]["completeLogin"];
  refreshSession: Parameters<typeof createAuthController>[0]["refreshSession"];
  logout: Parameters<typeof createAuthController>[0]["logout"];
  logoutAll: Parameters<typeof createAuthController>[0]["logoutAll"];

  requireAuth: ReturnType<typeof createRequireAuthMiddleware>;
};

export const createAuthRouter = (dependencies: AuthRouteDependencies) => {
  const router = Router();
  const controller = createAuthController(dependencies);

  router.post(
    "/register",
    validateRequest(registerSchema),
    controller.register,
  );
  router.get(
    "/verify-email",
    validateRequest(verifyEmailSchema),
    controller.verifyEmail,
  );
  router.post(
    "/resend-verification",
    validateRequest(resendVerificationSchema),
    controller.resendVerification,
  );

  router.post("/login", validateRequest(loginSchema), controller.login);
  router.post(
    "/verify-login-otp",
    validateRequest(verifyLoginOtpSchema),
    controller.verifyLoginOtp,
  );

  router.post("/refresh", controller.refresh);

  router.get("/me", dependencies.requireAuth, controller.me);
  router.post("/logout", dependencies.requireAuth, controller.logout);
  router.post("/logout-all", dependencies.requireAuth, controller.logoutAll);

  return router;
};
