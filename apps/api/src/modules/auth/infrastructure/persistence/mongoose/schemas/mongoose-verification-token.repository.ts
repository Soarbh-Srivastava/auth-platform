import type { VerificationTokenRepository } from "../../../../domain/repositories/verification-token.repository";
import { VerificationTokenModel } from "../schemas/verification-token.schema.js";

export const createMongooseVerificationTokenRepository =
  (): VerificationTokenRepository => ({
    create: async (data) => {
      await VerificationTokenModel.create(data);
    },

    consumeValidToken: async (tokenHash, now = new Date()) => {
      const filter = {
        tokenHash,
        expiresAt: { $gt: now },
      } as never;
      const token =
        await VerificationTokenModel.findOneAndDelete(filter).lean();

      if (!token) {
        return null;
      }

      return {
        userId: String(token.userId),
      };
    },

    deleteByUserId: async (userId) => {
      await VerificationTokenModel.deleteMany({ userId });
    },
  });
