import cookieParser from "cookie-parser";
import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

import type { Session } from "../../domain/entities/session.entity";
import type { SessionRepository } from "../../domain/repositories/session.repository";
import type { AccessTokenPayload, AccessTokenService } from "../../application/services/access-token.service";
import { errorHandler } from "../../../../shared/errors/error-handler";
import { createRequireAuthMiddleware } from "./require-auth.middleware.js";

const createSession = (overrides: Partial<Session> = {}): Session => ({
  id: "session-123",
  userId: "user-123",
  refreshTokenHash: "refresh-token-hash",
  previousRefreshTokenHashes: [],
  expiresAt: new Date(Date.now() + 60_000),
  revokedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const createHarness = ({
  session = createSession(),
  payload = {
    userId: "user-123",
    sessionId: "session-123",
    issuedAt: Math.floor(Date.now() / 1000),
    expiresAt: Math.floor(Date.now() / 1000) + 60,
  },
}: {
  session?: Session | null;
  payload?: AccessTokenPayload | null;
} = {}) => {
  const sessionRepository: SessionRepository = {
    create: vi.fn(),
    findById: vi.fn().mockResolvedValue(session),
    findByCurrentRefreshTokenHash: vi.fn(),
    findByPreviousRefreshTokenHash: vi.fn(),
    rotateRefreshToken: vi.fn(),
    revokeById: vi.fn(),
    revokeAllByUserId: vi.fn(),
  };
  const accessTokenService: AccessTokenService = {
    sign: vi.fn(),
    verify: vi.fn().mockResolvedValue(payload),
  };

  const app = express();
  app.use(cookieParser());
  app.get(
    "/protected",
    createRequireAuthMiddleware({ sessionRepository, accessTokenService }),
    (_req, res) => {
      res.status(200).json({ auth: res.locals.auth });
    },
  );
  app.use(errorHandler);

  return { app, sessionRepository, accessTokenService };
};

describe("requireAuth middleware", () => {
  it("rejects a missing access cookie", async () => {
    const { app, accessTokenService } = createHarness();

    const response = await request(app).get("/protected");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
    expect(accessTokenService.verify).not.toHaveBeenCalled();
  });

  it("rejects an invalid JWT", async () => {
    const { app } = createHarness({ payload: null });

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=invalid-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_ACCESS_TOKEN");
  });

  it("rejects an expired JWT", async () => {
    const { app, accessTokenService } = createHarness({ payload: null });

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=expired-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_ACCESS_TOKEN");
    expect(accessTokenService.verify).toHaveBeenCalledWith("expired-jwt");
  });

  it("rejects a token whose session does not exist", async () => {
    const { app } = createHarness({ session: null });

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=valid-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_SESSION");
  });

  it("rejects a revoked session", async () => {
    const { app } = createHarness({
      session: createSession({ revokedAt: new Date() }),
    });

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=valid-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_SESSION");
  });

  it("rejects an expired session", async () => {
    const { app } = createHarness({
      session: createSession({ expiresAt: new Date(Date.now() - 1) }),
    });

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=valid-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_SESSION");
  });

  it("rejects a session belonging to another user", async () => {
    const { app } = createHarness({
      session: createSession({ userId: "another-user" }),
    });

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=valid-jwt");

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_SESSION");
  });

  it("stores the authenticated user and session in response locals", async () => {
    const { app } = createHarness();

    const response = await request(app)
      .get("/protected")
      .set("Cookie", "access_token=valid-jwt");

    expect(response.status).toBe(200);
    expect(response.body.auth).toEqual({
      userId: "user-123",
      sessionId: "session-123",
    });
  });
});
