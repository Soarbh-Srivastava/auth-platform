import { describe, expect, it } from "vitest";
import { createVerificationEmailTemplate } from "./verification-email.template.js";

describe("verification email template", () => {
  it("creates an HTML and plain-text email", () => {
    const email = createVerificationEmailTemplate({
      name: "Test User",
      verificationUrl: "http://localhost:5173/verify-email?token=abc123",
    });

    expect(email.subject).toBe("Verify your email address");
    expect(email.html).toContain("Verify Email Address");
    expect(email.html).toContain("Test User");
    expect(email.text).toContain("abc123");
  });

  it("escapes HTML in the user's name", () => {
    const email = createVerificationEmailTemplate({
      name: '<script>alert("xss")</script>',
      verificationUrl: "http://localhost:5173/verify-email?token=abc123",
    });

    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
  });

  it("includes the verification link in both formats", () => {
    const url = "http://localhost:5173/verify-email?token=abc123";

    const email = createVerificationEmailTemplate({
      name: "Test User",
      verificationUrl: url,
    });

    expect(email.html).toContain(url);
    expect(email.text).toContain(url);
  });

  it("includes expiry information", () => {
    const email = createVerificationEmailTemplate({
      name: "Test User",
      verificationUrl: "http://localhost:5173/verify-email?token=abc123",
    });

    expect(email.html).toContain("24 hours");
    expect(email.text).toContain("24 hours");
  });
});
