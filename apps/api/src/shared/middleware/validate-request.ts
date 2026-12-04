import type { Request, Response, NextFunction } from "express";
import type { ZodType } from "zod";
import { createAppError } from "../errors/app-error.js";

export const validateRequest = (schema: ZodType) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse({
      ...req.body,
      ...req.query,
    });

    if (!result.success) {
      next(
        createAppError(
          400,
          "VALIDATION_ERROR",
          "The request contains invalid data.",
        ),
      );
      return;
    }

    req.body = result.data;
    next();
  };
};
