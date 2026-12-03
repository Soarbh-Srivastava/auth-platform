import type { CreateVerificationTokenData } from "../entities/verification-token.entity.js";

export type VerificationTokenRepository = {
  create: (data: CreateVerificationTokenData) => Promise<void>;

  consumeValidToken: (
    tokenHash: string,
    now?: Date,
  ) => Promise<{ userId: string } | null>;

  deleteByUserId: (userId: string) => Promise<void>;
};
