import type { LoginOtpRepository } from "../../../../domain/repositories/login-otp.repository";

import { LoginOtpModel } from "../models/login-otp.model";

export const createMongooseLoginOtpRepository = (): LoginOtpRepository => ({
  create: async (input) => {
    await LoginOtpModel.create(input);
  },

  findByUserId: async (userId) => {
    const document = await LoginOtpModel.findOne()
      .where("userId")
      .equals(userId)
      .lean();

    if (!document) return null;

    return {
      id: document._id.toString(),
      userId: document.userId.toString(),
      otpHash: document.otpHash,
      expiresAt: document.expiresAt,
      attempts: document.attempts,
      createdAt: document.createdAt,
    };
  },

  incrementAttemptsIfAllowed: async (userId, maxAttempts, now) => {
    const document = await LoginOtpModel.findOneAndUpdate(
      {
        userId,
        attempts: { $lt: maxAttempts },
        expiresAt: { $gt: now },
      },
      { $inc: { attempts: 1 } },
      { returnDocument: "after" },
    )
      .select({ attempts: 1 })
      .lean();

    return document?.attempts ?? null;
  },

  consumeById: async (id) => {
    const document = await LoginOtpModel.findByIdAndDelete(id)
      .select({ _id: 1 })
      .lean();

    return document !== null;
  },

  deleteByUserId: async (userId) => {
    await LoginOtpModel.deleteOne().where("userId").equals(userId);
  },
  consumeIfValid: async (id, otpHash, now, maxAttempts) => {
    const document = await LoginOtpModel.findOneAndDelete({
      _id: id,
      otpHash,
      expiresAt: { $gt: now },
      attempts: { $lte: maxAttempts },
    })
      .select({ _id: 1 })
      .lean();

    return document !== null;
  },
});
