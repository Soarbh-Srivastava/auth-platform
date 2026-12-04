import type { Request, Response, NextFunction } from "express";
import type { RegisterInput } from "@auth-platform/contracts";

type AuthControllerDependencies = {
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
};

export const createAuthController = (
  dependencies: AuthControllerDependencies,
) => ({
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
});
