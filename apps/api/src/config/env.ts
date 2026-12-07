import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().positive().default(3000),
  MONGODB_URI: z.string().min(1, "MongoDB URI is required"),
  CLIENT_URL: z.url(),
  ACCESS_TOKEN_SECRET: z
    .string()
    .min(32, "Access token secret must be at least 32 characters"),
  REFRESH_TOKEN_SECRET: z.string().optional(),
  OTP_HASH_SECRET: z
    .string()
    .min(32, "OTP hash secret must be at least 32 characters"),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(1),
  API_URL: z.url().default("http://127.0.0.1:3000"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment variables:", z.treeifyError(result.error));
  process.exit(1);
}

export const env = Object.freeze(result.data);
