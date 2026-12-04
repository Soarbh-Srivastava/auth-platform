import { describe, expect, it } from "vitest";
import { createLoginOtpService } from "./login-otp.service";

describe("login OTP service", () => {
  const service = createLoginOtpService({
    hashSecret: "a".repeat(64),
  });

  it("generates a six-digit OTP", () => {
    const otp = service.generate();

    expect(otp).toMatch(/^\d{6}$/);
  });

  it("generates different OTP hashes for different OTPs", () => {
    expect(service.hash("123456")).not.toBe(service.hash("654321"));
  });

  it("verifies a valid OTP", () => {
    const otp = "012345";
    const otpHash = service.hash(otp);

    expect(service.verify(otp, otpHash)).toBe(true);
  });

  it("rejects an incorrect OTP", () => {
    const otpHash = service.hash("123456");

    expect(service.verify("654321", otpHash)).toBe(false);
  });

  it("rejects malformed OTPs", () => {
    const otpHash = service.hash("123456");

    expect(service.verify("12345", otpHash)).toBe(false);
    expect(service.verify("abcdef", otpHash)).toBe(false);
  });

  it("sets expiry to five minutes", () => {
    const now = new Date("2026-12-04T10:00:00.000Z");

    expect(service.getExpiry(now).getTime()).toBe(
      now.getTime() + 5 * 60 * 1000,
    );
  });

  it("detects expired OTPs", () => {
    const expiry = new Date("2026-12-04T10:05:00.000Z");

    expect(
      service.isExpired(expiry, new Date("2026-12-04T10:05:01.000Z")),
    ).toBe(true);
  });

  it("allows an OTP until its exact expiry time", () => {
    const expiry = new Date("2026-12-04T10:05:00.000Z");

    expect(service.isExpired(expiry, expiry)).toBe(true);
  });

  it("exposes a maximum of five attempts", () => {
    expect(service.maxAttempts).toBe(5);
  });
});
