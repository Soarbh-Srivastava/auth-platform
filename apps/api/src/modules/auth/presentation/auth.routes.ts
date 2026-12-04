import { Router } from "express";
import {
  registerSchema,
  verifyEmailSchema,
  resendVerificationSchema,
} from "@auth-platform/contracts";

import { createAuthController } from "./auth.controller.js";
import { validateRequest } from "../../../shared/middleware/validate-request.js";

type AuthRouteDependencies = {
  registerUserWithVerification: Parameters<
    typeof createAuthController
  >[0]["registerUserWithVerification"];

  verifyEmail: Parameters<typeof createAuthController>[0]["verifyEmail"];

  resendVerificationEmail: Parameters<
    typeof createAuthController
  >[0]["resendVerificationEmail"];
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

  return router;
};
