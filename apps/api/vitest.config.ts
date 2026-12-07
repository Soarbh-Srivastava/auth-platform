import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    env: {
      ACCESS_TOKEN_SECRET: "test-access-token-secret-32-characters-min",
      OTP_HASH_SECRET: "test-otp-hash-secret-32-characters-min",
    },
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
    },
  },
});
