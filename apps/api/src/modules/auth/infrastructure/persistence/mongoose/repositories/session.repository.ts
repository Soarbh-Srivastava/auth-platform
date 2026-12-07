import type { Types } from "mongoose";

import type { Session } from "../../../../domain/entities/session.entity";
import type { SessionRepository } from "../../../../domain/repositories/session.repository";

import { SessionModel } from "../models/session.model";
import type { SessionDocument } from "../schemas/session.schema";

const mapSession = (
  session: SessionDocument & { _id: Types.ObjectId },
): Session => ({
  id: session._id.toString(),
  userId: session.userId.toString(),
  refreshTokenHash: session.refreshTokenHash,
  previousRefreshTokenHashes: session.previousRefreshTokenHashes,
  expiresAt: session.expiresAt,
  revokedAt: session.revokedAt ?? null,
  createdAt: session.createdAt,
  updatedAt: session.updatedAt,
});

export const createMongooseSessionRepository = (): SessionRepository => ({
  create: async (input) => {
    const document = await SessionModel.create({
      ...input,
      previousRefreshTokenHashes: [],
      revokedAt: null,
    });

    return mapSession(document);
  },

  findById: async (id) => {
    const document = await SessionModel.findById(id).lean();

    return document ? mapSession(document) : null;
  },

  findByCurrentRefreshTokenHash: async (hash) => {
    const document = await SessionModel.findOne({
      refreshTokenHash: hash,
    }).lean();

    return document ? mapSession(document) : null;
  },

  findByPreviousRefreshTokenHash: async (hash) => {
    const session = await SessionModel.findOne({
      previousRefreshTokenHashes: hash,
    }).lean();

    return session ? mapSession(session) : null;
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
