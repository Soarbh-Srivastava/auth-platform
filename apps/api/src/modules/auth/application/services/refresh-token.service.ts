import { createHash, randomBytes } from "node:crypto";

export type RefreshTokenService = {
  generate: () => string;
  hash: (token: string) => string;
};

export const createRefreshTokenService = (): RefreshTokenService => {
  const generate = (): string => randomBytes(32).toString("base64url");

  const hash = (token: string): string =>
    createHash("sha256").update(token).digest("hex");

  return { generate, hash };
};
