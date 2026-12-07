import type { SessionRepository } from "../../domain/repositories/session.repository";
import type { AccessTokenService } from "../services/access-token.service";
import type { RefreshTokenService } from "../services/refresh-token.service";
import { createAppError } from "../../../../shared/errors/app-error";

type RefreshSessionDependencies = {
  sessionRepository: SessionRepository;
  accessTokenService: AccessTokenService;
  refreshTokenService: RefreshTokenService;
};

type RefreshSessionInput = {
  refreshToken: string;
};

const REFRESH_TOKEN_EXPIRY_DAYS = 30;

export const createRefreshSessionUseCase = ({
  sessionRepository,
  accessTokenService,
  refreshTokenService,
}: RefreshSessionDependencies) => {
  return async ({ refreshToken }: RefreshSessionInput) => {
    const currentTokenHash = refreshTokenService.hash(refreshToken);
    const now = new Date();

    const session =
      await sessionRepository.findByCurrentRefreshTokenHash(currentTokenHash);

    if (!session) {
      const previousSession =
        await sessionRepository.findByPreviousRefreshTokenHash(
          currentTokenHash,
        );

      if (previousSession) {
        await sessionRepository.revokeById(previousSession.id, now);
      }

      throw createAppError(
        401,
        "INVALID_REFRESH_TOKEN",
        "Refresh token is invalid or expired",
      );
    }

    if (session.revokedAt !== null || session.expiresAt <= now) {
      throw createAppError(
        401,
        "INVALID_REFRESH_TOKEN",
        "Refresh token is invalid or expired",
      );
    }

    const newRefreshToken = refreshTokenService.generate();
    const newRefreshTokenHash = refreshTokenService.hash(newRefreshToken);

    const rotated = await sessionRepository.rotateRefreshToken({
      sessionId: session.id,
      currentTokenHash,
      newTokenHash: newRefreshTokenHash,
      now,
    });

    if (!rotated) {
      // Another request may have rotated this token concurrently.
      // Check whether it has now become a previously used token.
      const reusedSession =
        await sessionRepository.findByPreviousRefreshTokenHash(
          currentTokenHash,
        );

      if (reusedSession) {
        await sessionRepository.revokeById(reusedSession.id, now);
      }

      throw createAppError(
        401,
        "INVALID_REFRESH_TOKEN",
        "Refresh token is invalid or expired",
      );
    }

    try {
      const accessToken = await accessTokenService.sign(
        session.userId,
        session.id,
      );

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

      return {
        accessToken,
        refreshToken: newRefreshToken,
        sessionId: session.id,
        expiresAt,
      };
    } catch (error) {
      await sessionRepository.revokeById(session.id, new Date());
      throw error;
    }
  };
};
