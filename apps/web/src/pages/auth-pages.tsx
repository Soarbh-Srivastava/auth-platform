import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Link,
  Navigate,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { useAuth } from "../auth/auth-context";
import { authApi, getApiErrorMessage } from "../lib/auth-api";

type AuthCardProps = {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  footer: ReactNode;
};

const AuthCard = ({
  eyebrow,
  title,
  description,
  children,
  footer,
}: AuthCardProps) => (
  <main className="auth-main">
    <section className="auth-card">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="auth-description">{description}</p>
      {children}
      <div className="auth-footer">{footer}</div>
    </section>
  </main>
);

const FormError = ({ children }: { children: string }) => (
  <p className="form-message form-message-error" role="alert">
    {children}
  </p>
);

export const RegisterPage = () => {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      await authApi.register({ name, email, password });
      navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not create your account."));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthCard
      eyebrow="Get started"
      title="Create your account"
      description="Sign up with your email. We’ll send you a link to verify it."
      footer={
        <>
          Already have an account? <Link to="/login">Sign in</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Full name
          <input
            autoComplete="name"
            maxLength={100}
            minLength={2}
            name="name"
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </label>
        <label>
          Email address
          <input
            autoComplete="email"
            maxLength={254}
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="new-password"
            maxLength={128}
            minLength={12}
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <span className="field-hint">Use at least 12 characters.</span>
        </label>
        {error && <FormError>{error}</FormError>}
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthCard>
  );
};

export const VerifyEmailPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email") ?? "";
  const [status, setStatus] = useState<
    "waiting" | "verifying" | "verified" | "error"
  >(token ? "verifying" : "waiting");
  const [error, setError] = useState("");
  const [resendMessage, setResendMessage] = useState("");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token) {
      setStatus("waiting");
      return;
    }

    let active = true;
    setStatus("verifying");
    setError("");

    void authApi
      .verifyEmail(token)
      .then(() => {
        if (active) setStatus("verified");
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setError(
          getApiErrorMessage(
            requestError,
            "This verification link is invalid or has expired.",
          ),
        );
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [token]);

  const resendVerification = async () => {
    if (!email) return;
    setResending(true);
    setError("");
    setResendMessage("");

    try {
      await authApi.resendVerification(email);
      setResendMessage("If your account needs verification, a new link is on its way.");
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not resend the email."));
    } finally {
      setResending(false);
    }
  };

  const title =
    status === "verified"
      ? "Email verified"
      : status === "verifying"
        ? "Verifying your email"
        : status === "error"
          ? "Verification didn’t work"
          : "Check your inbox";

  return (
    <AuthCard
      eyebrow="Email verification"
      title={title}
      description={
        status === "verified"
          ? "Your account is ready. Sign in to continue."
          : status === "verifying"
            ? "Please wait while we confirm your email address."
            : status === "error"
              ? "The link may have expired. Request a fresh one and try again."
              : `We sent a verification link${email ? ` to ${email}` : ""}. Open it to finish creating your account.`
      }
      footer={
        status === "verified" ? (
          <Link to="/login">Continue to sign in</Link>
        ) : (
          <Link to="/register">Back to registration</Link>
        )
      }
    >
      {status === "verifying" && (
        <p className="form-message" role="status">
          Verifying…
        </p>
      )}
      {status === "error" && error && <FormError>{error}</FormError>}
      {resendMessage && (
        <p className="form-message form-message-success" role="status">
          {resendMessage}
        </p>
      )}
      {email && status !== "verified" && (
        <button
          className="secondary-button"
          disabled={resending}
          onClick={() => void resendVerification()}
          type="button"
        >
          {resending ? "Sending…" : "Resend verification email"}
        </button>
      )}
    </AuthCard>
  );
};

export const LoginPage = () => {
  const navigate = useNavigate();
  const { status } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (status === "authenticated") {
    return <Navigate replace to="/app" />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const { userId } = await authApi.requestLoginOtp({ email, password });
      const query = new URLSearchParams({ userId, email });
      navigate(`/verify-otp?${query.toString()}`);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not start sign in."));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in"
      description="Enter your details and we’ll email you a one-time code."
      footer={
        <>
          New here? <Link to="/register">Create an account</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Email address
          <input
            autoComplete="email"
            maxLength={254}
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label>
          Password
          <input
            autoComplete="current-password"
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        {error && <FormError>{error}</FormError>}
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Sending code…" : "Continue"}
        </button>
      </form>
    </AuthCard>
  );
};

export const VerifyOtpPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { completeLogin } = useAuth();
  const userId = searchParams.get("userId") ?? "";
  const email = searchParams.get("email") ?? "";
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  if (!userId) {
    return <Navigate replace to="/login" />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setPending(true);

    try {
      const { user } = await authApi.verifyLoginOtp({ userId, otp });
      completeLogin(user);
      navigate("/app", { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not verify that code."));
    } finally {
      setPending(false);
    }
  };

  return (
    <AuthCard
      eyebrow="Two-step sign in"
      title="Enter your code"
      description={`We sent a six-digit code${email ? ` to ${email}` : ""}.`}
      footer={
        <>
          Need a new code? <Link to="/login">Start again</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        <label>
          Verification code
          <input
            autoComplete="one-time-code"
            autoFocus
            inputMode="numeric"
            maxLength={6}
            minLength={6}
            name="otp"
            onChange={(event) =>
              setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
            }
            pattern="[0-9]{6}"
            required
            value={otp}
          />
        </label>
        {error && <FormError>{error}</FormError>}
        <button className="primary-button" disabled={pending} type="submit">
          {pending ? "Checking code…" : "Verify and sign in"}
        </button>
      </form>
    </AuthCard>
  );
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const handleLogout = async () => {
    setError("");
    setPending(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not sign out."));
    } finally {
      setPending(false);
    }
  };

  return (
    <main className="dashboard-main">
      <section className="dashboard-card">
        <div className="dashboard-heading">
          <div>
            <p className="eyebrow">Your account</p>
            <h1>{user ? `Welcome, ${user.name}` : "You’re signed in"}</h1>
          </div>
          <span className="status-pill">Authenticated</span>
        </div>
        <p className="auth-description">
          {user
            ? user.email
            : "Your session has been restored securely."}
        </p>
        {error && <FormError>{error}</FormError>}
        <button
          className="secondary-button"
          disabled={pending}
          onClick={() => void handleLogout()}
          type="button"
        >
          {pending ? "Signing out…" : "Sign out"}
        </button>
      </section>
    </main>
  );
};
