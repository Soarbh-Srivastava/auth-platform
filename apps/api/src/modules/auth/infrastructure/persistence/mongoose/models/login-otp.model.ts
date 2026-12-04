import mongoose, { type Model } from "mongoose";

import {
  loginOtpSchema,
  type LoginOtpDocument,
} from "../schemas/login-otp.schema";

export const LoginOtpModel: Model<LoginOtpDocument> =
  (mongoose.models.LoginOtp as Model<LoginOtpDocument> | undefined) ??
  mongoose.model<LoginOtpDocument>("LoginOtp", loginOtpSchema);
