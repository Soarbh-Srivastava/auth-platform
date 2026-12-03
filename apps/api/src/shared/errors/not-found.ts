import type { RequestHandler } from "express";

import { createAppError } from "./app-error";

export const notFoundHandler: RequestHandler = (req, _res, next) => {
  next(
    createAppError(
      404,
      "ROUTE_NOT_FOUND",
      `Route ${req.method} ${req.originalUrl} not found`,
    ),
  );
};
