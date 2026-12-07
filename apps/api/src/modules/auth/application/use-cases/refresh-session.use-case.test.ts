import { describe, expect, it, vi } from "vitest";

import type { Session } from "../../domain/entities/session.entity";
import type { SessionRepository } from "../../domain/repositories/session.repository";
import type { AccessTokenService } from "../services/access-token.service";
import type { RefreshTokenService } from "../services/refresh-token.service";
import { createRefreshSessionUseCase } from "./refresh-session.use-case.js";

const REFRESH_TOKEN = "old-refresh-token";
const REFRESH_TOKEN_HASH = "hash:old-refresh-token";
const NEW_REFRESH_TOKEN = "new-refresh-token";

const createSession = (overrides: Partial<Session> = {}): Session => ({
  id: "session-123",
  userId: "user-123",
  refreshTokenHash: REFRESH_TOKEN_HASH,
  previousRefreshTokenHashes: [],
  expiresAt: new Date(Date.now() + 60_000),
  revokedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const createHarness = (session = createSession()) => {
  const sessionRepository: SessionRepository = {
    create: vi.fn(),
    findById: vi.fn(),
    findByCurrentRefreshTokenHash: vi.fn().mockResolvedValue(session),
    findByPreviousRefreshTokenHash: vi.fn().mockResolvedValue(null),
    rotateRefreshToken: vi.fn().mockResolvedValue(true),
    revokeById: vi.fn().mockResolvedValue(true),
    revokeAllByUserId: vi.fn(),
  };
  const accessTokenService: AccessTokenService = {
    sign: vi.fn().mockResolvedValue("access-token"),
    verify: vi.fn().mockResolvedValue(null),
  };
  const refreshTokenService: RefreshTokenService = {
    generate: vi.fn().mockReturnValue(NEW_REFRESH_TOKEN),
    hash: vi.fn((token: string) => `hash:${token}`),
  };

  return {
    refreshSession: createRefreshSessionUseCase({
      sessionRepository,
      accessTokenService,
      refreshTokenService,
    }),
    sessionRepository,
    accessTokenService,
    refreshTokenService,
  };
};

describe("refreshSession", () => {
  it("rotates a valid current refresh token", async () => {
    const { refreshSession, sessionRepository } = createHarness();

    const result = await refreshSession({ refreshToken: REFRESH_TOKEN });

    expect(result.refreshToken).toBe(NEW_REFRESH_TOKEN);
    expect(result.sessionId).toBe("session-123");
    expect(sessionRepository.rotateRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        sessionId: "session-123",
        currentTokenHash: REFRESH_TOKEN_HASH,
        newTokenHash: `hash:${NEW_REFRESH_TOKEN}`,
      }),
    );
  });

  it("saves the old token hash as a previously used hash during rotation", async () => {
    const session = createSession();
    const { refreshSession, sessionRepository } = createHarness(session);
    vi.mocked(sessionRepository.rotateRefreshToken).mockImplementation(
      async ({ currentTokenHash }) => {
        session.previousRefreshTokenHashes.push(currentTokenHash);
        return true;
      },
    );

    await refreshSession({ refreshToken: REFRESH_TOKEN });

    expect(session.previousRefreshTokenHashes).toContain(REFRESH_TOKEN_HASH);
  });

  it("issues the access token for the existing session", async () => {
    const { refreshSession, accessTokenService } = createHarness();

    const result = await refreshSession({ refreshToken: REFRESH_TOKEN });

    expect(accessTokenService.sign).toHaveBeenCalledWith(
      "user-123",
      "session-123",
    );
    expect(result.accessToken).toBe("access-token");
    expect(result.sessionId).toBe("session-123");
  });

  it("rejects an invalid refresh token with 401", async () => {
    const { refreshSession, sessionRepository } = createHarness();
    vi.mocked(
      sessionRepository.findByCurrentRefreshTokenHash,
    ).mockResolvedValue(null);

    await expect(
      refreshSession({ refreshToken: REFRESH_TOKEN }),
    ).rejects.toMatchObject({
      statusCode: 401,
      code: "INVALID_REFRESH_TOKEN",
    });
    expect(sessionRepository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it("revokes the session when a previously used token is presented", async () => {
    const session = createSession({
      previousRefreshTokenHashes: [REFRESH_TOKEN_HASH],
    });
    const { refreshSession, sessionRepository } = createHarness(session);
    vi.mocked(
      sessionRepository.findByCurrentRefreshTokenHash,
    ).mockResolvedValue(null);
    vi.mocked(
      sessionRepository.findByPreviousRefreshTokenHash,
    ).mockResolvedValue(session);

    await expect(
      refreshSession({ refreshToken: REFRESH_TOKEN }),
    ).rejects.toMatchObject({ statusCode: 401 });

    expect(sessionRepository.revokeById).toHaveBeenCalledWith(
      session.id,
      expect.any(Date),
    );
  });

  it("rejects an expired session", async () => {
    const session = createSession({ expiresAt: new Date(Date.now() - 1) });
    const { refreshSession, sessionRepository } = createHarness(session);

    await expect(
      refreshSession({ refreshToken: REFRESH_TOKEN }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(sessionRepository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it("rejects a revoked session", async () => {
    const session = createSession({ revokedAt: new Date() });
    const { refreshSession, sessionRepository } = createHarness(session);

    await expect(
      refreshSession({ refreshToken: REFRESH_TOKEN }),
    ).rejects.toMatchObject({ statusCode: 401 });
    expect(sessionRepository.rotateRefreshToken).not.toHaveBeenCalled();
  });

  it("allows only one concurrent refresh and revokes on token reuse", async () => {
    const session = createSession();
    const { refreshSession, sessionRepository } = createHarness(session);
    let rotationCount = 0;
    vi.mocked(sessionRepository.rotateRefreshToken).mockImplementation(
      async () => {
        rotationCount += 1;
        return rotationCount === 1;
      },
    );
    vi.mocked(
      sessionRepository.findByPreviousRefreshTokenHash,
    ).mockResolvedValue(session);

    const results = await Promise.allSettled([
      refreshSession({ refreshToken: REFRESH_TOKEN }),
      refreshSession({ refreshToken: REFRESH_TOKEN }),
    ]);

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(
      1,
    );
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(
      1,
    );
    expect(sessionRepository.rotateRefreshToken).toHaveBeenCalledTimes(2);
    expect(sessionRepository.revokeById).toHaveBeenCalledWith(
      session.id,
      expect.any(Date),
    );
  });

  it("revokes the session if access-token signing fails", async () => {
    const error = new Error("signing failed");
    const { refreshSession, accessTokenService, sessionRepository } =
      createHarness();
    vi.mocked(accessTokenService.sign).mockRejectedValue(error);

    await expect(
      refreshSession({ refreshToken: REFRESH_TOKEN }),
    ).rejects.toBe(error);
    expect(sessionRepository.revokeById).toHaveBeenCalledWith(
      "session-123",
      expect.any(Date),
    );
  });
});
