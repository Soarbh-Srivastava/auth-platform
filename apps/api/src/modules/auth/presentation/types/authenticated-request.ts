import type { ParamsDictionary, Query } from "express-serve-static-core";

export type AuthenticatedUser = {
  userId: string;
  sessionId: string;
};

export type AuthenticatedLocals = Record<string, unknown> & {
  auth?: AuthenticatedUser;
};

export type AuthenticatedRequestHandler = import("express").RequestHandler<
  ParamsDictionary,
  unknown,
  unknown,
  Query,
  AuthenticatedLocals
>;
