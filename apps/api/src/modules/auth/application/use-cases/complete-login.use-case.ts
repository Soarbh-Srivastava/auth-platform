import type { SessionRepository } from "../../domain/repositories/session.repository";
import type { AccessTokenService } from "../services/access-token.service";
import type { RefreshTokenService } from "../services/refresh-token.service";

const REFRESH_TOKEN_EXPIRY_DAYS = 30;

export type CompleteLoginInput = {
  userId: string;
};

export type CompleteLoginDependencies = {
  sessionRepository: SessionRepository;
  accessTokenService: AccessTokenService;
  refreshTokenService: RefreshTokenService;
};

export const createCompleteLoginUseCase = ({
  sessionRepository,
  accessTokenService,
  refreshTokenService,
}: CompleteLoginDependencies) => {
  return async ({ userId }: CompleteLoginInput) => {
    const sessionExpiry = new Date();
    sessionExpiry.setDate(sessionExpiry.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

    const refreshToken = refreshTokenService.generate();
    const refreshTokenHash = refreshTokenService.hash(refreshToken);

    const session = await sessionRepository.create({
      userId,
      refreshTokenHash,
      expiresAt: sessionExpiry,
    });

    const accessToken = await accessTokenService.sign(userId, session.id);

    return {
      accessToken,
      refreshToken,
      sessionId: session.id,
      expiresAt: sessionExpiry,
    };
  };
};
