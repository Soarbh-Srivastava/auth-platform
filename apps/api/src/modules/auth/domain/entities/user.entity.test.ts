import { describe, expect, it } from "vitest";

import { createUser } from "./user.entity";

describe("createUser", () => {
  it("should normalize email and initialize verification status", () => {
    const now = new Date("2026-12-02T10:00:00Z");
    const user = createUser(
      {
        name: "John Doe",
        email: "jhon@example.com",
        passwordHash: "hashed-password",
      },
      "user-123",
      now,
    );
    expect(user.id).toBe("user-123");
    expect(user.email).toBe(false);
    expect(user.isEmailVerified).toBe(false);
    expect(user.createdAt).toEqual(now);
    expect(user.updatedAt).toEqual(now);
  });
});
