import type { SessionRepository } from "../../../../domain/repositories/session.repository";

import { SessionModel } from "../models/session.model";

export const createMongooseSessionRepository = (): SessionRepository => ({
  create: async (input) => {
    const document = await SessionModel.create({
      ...input,
      previousRefreshTokenHashes: [],
      revokedAt: null,
    });

    return {
      id: document._id.toString(),
      userId: document.userId.toString(),
      refreshTokenHash: document.refreshTokenHash,
      previousRefreshTokenHashes: document.previousRefreshTokenHashes,
      expiresAt: document.expiresAt,
      revokedAt: document.revokedAt ?? null,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  },

  findById: async (id) => {
    const document = await SessionModel.findById(id).lean();

    if (!document) return null;

    return {
      id: document._id.toString(),
      userId: document.userId.toString(),
      refreshTokenHash: document.refreshTokenHash,
      previousRefreshTokenHashes: document.previousRefreshTokenHashes,
      expiresAt: document.expiresAt,
      revokedAt: document.revokedAt ?? null,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  },

  findByCurrentRefreshTokenHash: async (hash) => {
    const document = await SessionModel.findOne({
      refreshTokenHash: hash,
    }).lean();

    if (!document) return null;

    return {
      id: document._id.toString(),
      userId: document.userId.toString(),
      refreshTokenHash: document.refreshTokenHash,
      previousRefreshTokenHashes: document.previousRefreshTokenHashes,
      expiresAt: document.expiresAt,
      revokedAt: document.revokedAt ?? null,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    };
  },

  rotateRefreshToken: async ({
    sessionId,
    currentTokenHash,
    newTokenHash,
    now,
  }) => {
    const result = await SessionModel.updateOne(
      {
        _id: sessionId,
        refreshTokenHash: currentTokenHash,
        revokedAt: null,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          refreshTokenHash: newTokenHash,
        },
        $addToSet: {
          previousRefreshTokenHashes: currentTokenHash,
        },
      },
    );

    return result.modifiedCount === 1;
  },

  revokeById: async (id, now) => {
    const result = await SessionModel.updateOne(
      {
        _id: id,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: now,
        },
      },
    );

    return result.modifiedCount === 1;
  },

  revokeAllByUserId: async (userId, now) => {
    await SessionModel.updateMany(
      {
        userId,
        revokedAt: null,
      },
      {
        $set: {
          revokedAt: now,
        },
      },
    );
  },
});
