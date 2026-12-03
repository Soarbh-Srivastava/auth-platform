export type VerificationToken = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
};

export type CreateVerificationTokenData = {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
};
