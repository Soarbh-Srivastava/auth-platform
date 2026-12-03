import mongoose, { Schema } from "mongoose";

const verificationTokenSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

// MongoDB automatically deletes expired tokens eventually.
// Application queries must still check expiresAt explicitly.
verificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const VerificationTokenModel =
  mongoose.models.VerificationToken ??
  mongoose.model("VerificationToken", verificationTokenSchema);
