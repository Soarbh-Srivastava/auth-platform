import mongoose from "mongoose";

import type { User } from "../../../../domain/entities/user.entity";

import type { UserRepository } from "../../../../domain/repositories/user.repository.js";

import { UserModel } from "../schemas/user.schema.js";

const toDomain = (document: {
  _id: mongoose.Types.ObjectId;
  name: string;
  email: string;
  passwordHash?: string;
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}): User => {
  if (!document.passwordHash) {
    throw new Error("Password hash was not selected");
  }

  return {
    id: document._id.toString(),
    name: document.name,
    email: document.email,
    passwordHash: document.passwordHash,
    isEmailVerified: document.isEmailVerified,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
  };
};

export const createMongooseUserRepository = (): UserRepository => ({
  findByEmail: async (email) => {
    const document = await UserModel.findOne()
      .where("email")
      .equals(email.trim().toLowerCase())
      .select("+passwordHash")
      .lean();

    return document ? toDomain(document) : null;
  },

  findById: async (id) => {
    if (!mongoose.isValidObjectId(id)) {
      return null;
    }

    const document = await UserModel.findOne()
      .where("_id")
      .equals(id)
      .select("+passwordHash")
      .lean();

    return document ? toDomain(document) : null;
  },

  create: async (data) => {
    const document = await UserModel.create({
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      passwordHash: data.passwordHash,
      isEmailVerified: false,
    });

    if (!document) {
      throw new Error("User creation failed");
    }

    return toDomain(document.toObject());
  },

  markEmailVerified: async (id) => {
    if (!mongoose.isValidObjectId(id)) {
      return false;
    }

    const result = await UserModel.updateOne(
      { _id: id },
      { $set: { isEmailVerified: true } },
    );

    return result.matchedCount === 1;
  },
  existsByEmail: async (email) => {
    const exists = await UserModel.exists({
      email: email.trim().toLowerCase(),
    });

    return Boolean(exists);
  },
});
