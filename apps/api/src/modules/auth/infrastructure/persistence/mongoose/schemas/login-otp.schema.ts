import { Schema, type InferSchemaType } from "mongoose";

export const loginOtpSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

export type LoginOtpDocument = InferSchemaType<typeof loginOtpSchema>;

loginOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
