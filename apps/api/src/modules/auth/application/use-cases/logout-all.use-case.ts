import type { SessionRepository } from "../../domain/repositories/session.repository";

type LogoutAllDependencies = {
  sessionRepository: SessionRepository;
};

type LogoutAllInput = {
  userId: string;
};

export const createLogoutAllUseCase = ({
  sessionRepository,
}: LogoutAllDependencies) => {
  return async ({ userId }: LogoutAllInput): Promise<void> => {
    await sessionRepository.revokeAllByUserId(userId, new Date());
  };
};
