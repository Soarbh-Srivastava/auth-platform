import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { mockedAuthApi } = vi.hoisted(() => ({
  mockedAuthApi: {
    register: vi.fn(),
    verifyEmail: vi.fn(),
    resendVerification: vi.fn(),
    requestLoginOtp: vi.fn(),
    verifyLoginOtp: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock("./lib/auth-api", () => ({
  authApi: mockedAuthApi,
  getApiErrorMessage: (_error: unknown, fallback: string) => fallback,
}));

import App from "./App";
import { authApi } from "./lib/auth-api";

const authenticatedUser = {
  id: "0123456789abcdef01234567",
  name: "Riley User",
  email: "riley@example.com",
  isEmailVerified: true,
};

const setPath = (path: string) => {
  window.history.replaceState({}, "", path);
};

describe("auth frontend", () => {
  afterEach(() => {
    cleanup();
  });

  beforeEach(() => {
    setPath("/register");
    vi.clearAllMocks();
    vi.mocked(authApi.refresh).mockRejectedValue({
      isAxiosError: true,
      response: { status: 401 },
    });
    vi.mocked(authApi.register).mockResolvedValue(undefined);
    vi.mocked(authApi.verifyEmail).mockResolvedValue(undefined);
    vi.mocked(authApi.resendVerification).mockResolvedValue(undefined);
    vi.mocked(authApi.requestLoginOtp).mockResolvedValue({
      userId: authenticatedUser.id,
    });
    vi.mocked(authApi.verifyLoginOtp).mockResolvedValue({
      user: authenticatedUser,
    });
    vi.mocked(authApi.logout).mockResolvedValue(undefined);
  });

  it("registers and offers verification resend", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(await screen.findByLabelText("Full name"), "Riley User");
    await user.type(
      await screen.findByLabelText("Email address"),
      "riley@example.com",
    );
    await user.type(
      await screen.findByLabelText("Password"),
      "A-strong-password-123",
    );
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(await screen.findByRole("heading", { name: "Check your inbox" }))
      .toBeInTheDocument();
    expect(authApi.register).toHaveBeenCalledWith({
      name: "Riley User",
      email: "riley@example.com",
      password: "A-strong-password-123",
    });

    await user.click(
      screen.getByRole("button", { name: "Resend verification email" }),
    );
    await waitFor(() => {
      expect(authApi.resendVerification).toHaveBeenCalledWith(
        "riley@example.com",
      );
    });
  });

  it("verifies the email link token", async () => {
    setPath("/verify-email?token=verification-token");
    render(<App />);

    expect(await screen.findByRole("heading", { name: "Email verified" }))
      .toBeInTheDocument();
    expect(authApi.verifyEmail).toHaveBeenCalledWith("verification-token");
  });

  it("requests and verifies an OTP, then signs in", async () => {
    const user = userEvent.setup();
    setPath("/login");
    render(<App />);

    await user.type(
      await screen.findByLabelText("Email address"),
      "riley@example.com",
    );
    await user.type(
      await screen.findByLabelText("Password"),
      "A-strong-password-123",
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(
      await screen.findByRole("heading", { name: "Enter your code" }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Verification code"), "123456");
    await user.click(
      screen.getByRole("button", { name: "Verify and sign in" }),
    );

    expect(
      await screen.findByRole("heading", { name: "Welcome, Riley User" }),
    ).toBeInTheDocument();
    expect(authApi.requestLoginOtp).toHaveBeenCalledWith({
      email: "riley@example.com",
      password: "A-strong-password-123",
    });
    expect(authApi.verifyLoginOtp).toHaveBeenCalledWith({
      userId: authenticatedUser.id,
      otp: "123456",
    });
  });

  it("redirects unauthenticated users from protected pages", async () => {
    setPath("/app");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeInTheDocument();
  });

  it("restores a session and supports logout", async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.refresh).mockResolvedValue(undefined);
    setPath("/app");
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "You’re signed in" }),
    ).toBeInTheDocument();
    expect(authApi.refresh).toHaveBeenCalledOnce();

    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("heading", { name: "Sign in" }))
      .toBeInTheDocument();
    expect(authApi.logout).toHaveBeenCalledOnce();
  });
});
