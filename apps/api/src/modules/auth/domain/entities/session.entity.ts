export type SessionId = string;

export type Session = {
  id: SessionId;
  userId: string;

  refreshTokenHash: string;
  previousRefreshTokenHashes: string[];

  expiresAt: Date;
  revokedAt: Date | null;

  createdAt: Date;
  updatedAt: Date;
};
