import type { Session } from "../entities/session.entity";

export type CreateSessionInput = {
  userId: string;
  refreshTokenHash: string;
  expiresAt: Date;
};

export type RotateSessionInput = {
  sessionId: string;
  currentTokenHash: string;
  newTokenHash: string;
  now: Date;
};

export type SessionRepository = {
  create(input: CreateSessionInput): Promise<Session>;

  findById(id: string): Promise<Session | null>;

  findByCurrentRefreshTokenHash(hash: string): Promise<Session | null>;

  rotateRefreshToken(input: RotateSessionInput): Promise<boolean>;

  revokeById(id: string, now: Date): Promise<boolean>;

  revokeAllByUserId(userId: string, now: Date): Promise<void>;

  findByPreviousRefreshTokenHash(hash: string): Promise<Session | null>;
};
