import type { SessionRepository } from "../../domain/repositories/session.repository";

type LogoutDependencies = {
  sessionRepository: SessionRepository;
};

type LogoutInput = {
  sessionId: string;
};

export const createLogoutUseCase = ({
  sessionRepository,
}: LogoutDependencies) => {
  return async ({ sessionId }: LogoutInput): Promise<void> => {
    await sessionRepository.revokeById(sessionId, new Date());
  };
};
