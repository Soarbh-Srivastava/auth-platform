export type LoginOtp = {
  id: string;
  userId: string;
  otpHash: string;
  expiresAt: Date;
  attempts: number;
  createdAt: Date;
};
