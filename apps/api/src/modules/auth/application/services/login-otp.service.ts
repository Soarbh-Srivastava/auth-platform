import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

type LoginOtpServiceDependencies = {
  hashSecret: string;
};

export const createLoginOtpService = ({
  hashSecret,
}: LoginOtpServiceDependencies) => {
  if (hashSecret.length < 32) {
    throw new Error("OTP_HASH_SECRET must be at least 32 characters");
  }

  const generate = (): string =>
    randomInt(0, 1_000_000).toString().padStart(OTP_LENGTH, "0");

  const hash = (otp: string): string =>
    createHmac("sha256", hashSecret).update(otp).digest("hex");

  const verify = (otp: string, otpHash: string): boolean => {
    if (!/^\d{6}$/.test(otp)) return false;

    const candidateHash = hash(otp);

    const candidateBuffer = Buffer.from(candidateHash, "hex");
    const storedBuffer = Buffer.from(otpHash, "hex");

    if (candidateBuffer.length !== storedBuffer.length) {
      return false;
    }

    return timingSafeEqual(candidateBuffer, storedBuffer);
  };

  const getExpiry = (now = new Date()): Date =>
    new Date(now.getTime() + OTP_TTL_MS);

  const isExpired = (expiresAt: Date, now = new Date()): boolean =>
    expiresAt.getTime() <= now.getTime();

  return {
    generate,
    hash,
    verify,
    getExpiry,
    isExpired,
    maxAttempts: MAX_OTP_ATTEMPTS,
  };
};

export type LoginOtpService = ReturnType<typeof createLoginOtpService>;
