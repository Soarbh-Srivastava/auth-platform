import "dotenv/config";

import { string, z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce.number().positive().default(3000),
  MONGODB_URI: string().min(1, "MongoDB URI is required"),
  CLIENT_URL: z.url(),
  ACCESS_TOKEN_SECRET: string().optional(),
  REFRESH_TOKEN_SECRET: string().optional(),
  RESEND_API_KEY: string().min(1),
  EMAIL_FROM: z.string().min(1),
  APP_URL: z.url(),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment variables:", z.treeifyError(result.error));
  process.exit(1);
}

export const env = Object.freeze(result.data);
