import express from "express";
import helmet from "helmet";
import cors from "cors";

import { env } from "./config/env";
import { createAuthRoutes } from "./modules/auth/presentation/auth.routes";

import { notFoundHandler } from "./shared/errors/not-found";
import { errorHandler } from "./shared/errors/error-handler";

export function createApp() {
  const app = express();

  app.use(helmet());

  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    }),
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/health", (_req, res) => {
    res.status(200).json({
      success: true,
      message: "API is healthy",
    });
  });

  app.use("/api/auth", createAuthRoutes());

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
