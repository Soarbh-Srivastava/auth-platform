import { createHash, randomBytes } from "node:crypto";

const TOKEN_EXPIRY_HOURS = 24;

export type GeneratedVerificationToken = {
  token: string;
  tokenHash: string;
  expiresAt: Date;
};

export const generateVerificationToken = (
  now = new Date(),
): GeneratedVerificationToken => {
  const token = randomBytes(32).toString("hex");

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const expiresAt = new Date(
    now.getTime() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
  );

  return {
    token,
    tokenHash,
    expiresAt,
  };
};

export const hashVerificationToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");
