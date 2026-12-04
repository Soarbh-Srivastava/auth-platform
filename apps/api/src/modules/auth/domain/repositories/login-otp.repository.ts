import type { LoginOtp } from "../entities/login-otp.entity";

export type CreateLoginOtpInput = {
  userId: string;
  otpHash: string;
  expiresAt: Date;
};

export type LoginOtpRepository = {
  create(input: CreateLoginOtpInput): Promise<void>;
  findByUserId(userId: string): Promise<LoginOtp | null>;
  incrementAttempts(userId: string): Promise<number | null>;
  consumeById(id: string): Promise<boolean>;
  deleteByUserId(userId: string): Promise<void>;
};
