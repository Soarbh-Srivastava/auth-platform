import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";

import { AuthProvider, useAuth } from "./auth/auth-context";
import { ProtectedRoute } from "./components/ProtectedRoute";
import {
  DashboardPage,
  LoginPage,
  RegisterPage,
  VerifyEmailPage,
  VerifyOtpPage,
} from "./pages/auth-pages";
import "./App.css";

const AppRoutes = () => {
  const { checkSession, sessionError, status } = useAuth();

  if (status === "loading") {
    return (
      <main className="loading-screen" role="status">
        Restoring your session…
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="site-header">
        <Link aria-label="Auth Platform home" className="brand" to="/">
          <span aria-hidden="true" className="brand-mark">
            A
          </span>
          <span>Auth Platform</span>
        </Link>
        {status === "authenticated" ? (
          <Link className="header-link" to="/app">
            Account
          </Link>
        ) : (
          <Link className="header-link" to="/login">
            Sign in
          </Link>
        )}
      </header>

      {sessionError && (
        <div className="session-alert" role="alert">
          <span>{sessionError}</span>
          <button onClick={() => void checkSession()} type="button">
            Try again
          </button>
        </div>
      )}

      <Routes>
        <Route
          element={
            <Navigate
              replace
              to={status === "authenticated" ? "/app" : "/login"}
            />
          }
          path="/"
        />
        <Route element={<RegisterPage />} path="/register" />
        <Route element={<VerifyEmailPage />} path="/verify-email" />
        <Route element={<LoginPage />} path="/login" />
        <Route element={<VerifyOtpPage />} path="/verify-otp" />
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardPage />} path="/app" />
        </Route>
        <Route
          element={
            <Navigate
              replace
              to={status === "authenticated" ? "/app" : "/login"}
            />
          }
          path="*"
        />
      </Routes>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
