import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import axios from "axios";

import {
  authApi,
  getApiErrorMessage,
  type AuthUser,
} from "../lib/auth-api";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthContextValue = {
  status: AuthStatus;
  user: AuthUser | null;
  sessionError: string | null;
  checkSession: () => Promise<void>;
  completeLogin: (user: AuthUser) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  const checkSession = useCallback(async () => {
    setStatus("loading");
    setSessionError(null);

    try {
      await authApi.refresh();
      setUser(null);
      setStatus("authenticated");
    } catch (error) {
      setUser(null);
      setStatus("unauthenticated");
      if (!(axios.isAxiosError(error) && error.response?.status === 401)) {
        setSessionError(
          getApiErrorMessage(error, "Could not restore your session."),
        );
      }
    }
  }, []);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  const completeLogin = useCallback((authenticatedUser: AuthUser) => {
    setUser(authenticatedUser);
    setSessionError(null);
    setStatus("authenticated");
  }, []);

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  return (
    <AuthContext.Provider
      value={{ status, user, sessionError, checkSession, completeLogin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth must be used inside AuthProvider");
  return auth;
};
