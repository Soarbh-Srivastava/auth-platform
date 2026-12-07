import type { SessionRepository } from "../../domain/repositories/session.repository";
import type { AccessTokenService } from "../../application/services/access-token.service";
import { createAppError } from "../../../../shared/errors/app-error";
import type { AuthenticatedRequestHandler } from "../types/authenticated-request";

type RequireAuthDependencies = {
  sessionRepository: SessionRepository;
  accessTokenService: AccessTokenService;
};

export const createRequireAuthMiddleware = ({
  sessionRepository,
  accessTokenService,
}: RequireAuthDependencies): AuthenticatedRequestHandler => {
  return async (req, res, next) => {
    try {
      const token = req.cookies?.access_token;

      if (typeof token !== "string" || !token) {
        return next(
          createAppError(401, "UNAUTHENTICATED", "Authentication required"),
        );
      }

      const payload = await accessTokenService.verify(token);

      if (!payload) {
        return next(
          createAppError(
            401,
            "INVALID_ACCESS_TOKEN",
            "Invalid or expired access token",
          ),
        );
      }

      const session = await sessionRepository.findById(payload.sessionId);

      if (
        !session ||
        session.userId !== payload.userId ||
        session.revokedAt !== null ||
        session.expiresAt <= new Date()
      ) {
        return next(
          createAppError(
            401,
            "INVALID_SESSION",
            "Session is invalid or expired",
          ),
        );
      }

      res.locals.auth = {
        userId: payload.userId,
        sessionId: payload.sessionId,
      };

      return next();
    } catch (error) {
      return next(error);
    }
  };
};
