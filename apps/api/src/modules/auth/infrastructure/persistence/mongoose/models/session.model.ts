import mongoose, { type Model } from "mongoose";

import {
  sessionSchema,
  type SessionDocument,
} from "../schemas/session.schema";

export const SessionModel: Model<SessionDocument> =
  (mongoose.models.Session as Model<SessionDocument> | undefined) ??
  mongoose.model<SessionDocument>("Session", sessionSchema);
