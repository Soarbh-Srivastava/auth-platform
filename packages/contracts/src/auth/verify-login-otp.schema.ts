import { z } from "zod";

export const verifyLoginOtpSchema = z.object({
  userId: z.string().regex(/^[a-f0-9]{24}$/i),
  otp: z.string().regex(/^\d{6}$/),
});

export type VerifyLoginOtpInput = z.infer<typeof verifyLoginOtpSchema>;
