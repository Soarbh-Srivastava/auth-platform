import { describe, expect, it } from "vitest";
import { createLoginOtpEmailTemplate } from "./login-otp-email.template";

describe("login OTP email template", () => {
  it("includes the OTP in HTML and text", () => {
    const result = createLoginOtpEmailTemplate({
      name: "Alex",
      otp: "012345",
      expiresInMinutes: 5,
    });

    expect(result.html).toContain("012345");
    expect(result.text).toContain("012345");
  });

  it("includes the expiration duration", () => {
    const result = createLoginOtpEmailTemplate({
      name: "Alex",
      otp: "123456",
      expiresInMinutes: 5,
    });

    expect(result.html).toContain("5 minutes");
    expect(result.text).toContain("5 minutes");
  });

  it("escapes HTML in the user's name", () => {
    const result = createLoginOtpEmailTemplate({
      name: "<script>alert('xss')</script>",
      otp: "123456",
      expiresInMinutes: 5,
    });

    expect(result.html).not.toContain("<script>");
    expect(result.html).toContain("&lt;script&gt;");
  });
});
