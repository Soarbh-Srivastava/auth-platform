import type { LoginOtp } from "../entities/login-otp.entity";

export type CreateLoginOtpInput = {
  userId: string;
  otpHash: string;
  expiresAt: Date;
};

export type LoginOtpRepository = {
  create(input: CreateLoginOtpInput): Promise<void>;
  findByUserId(userId: string): Promise<LoginOtp | null>;

  incrementAttemptsIfAllowed: (
    userId: string,
    maxAttempts: number,
    now: Date,
  ) => Promise<number | null>;

  consumeById(id: string): Promise<boolean>;
  consumeIfValid(
    id: string,
    otpHash: string,
    now: Date,
    maxAttempts: number,
  ): Promise<boolean>;
  deleteByUserId(userId: string): Promise<void>;
};
