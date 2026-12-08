import axios, {
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";
import type { RegisterInput } from "@auth-platform/contracts";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  isEmailVerified: boolean;
};

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
  message?: string;
};

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  authRetry?: boolean;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "",
  withCredentials: true,
});

let refreshRequest: Promise<void> | null = null;
const verificationRequests = new Map<string, Promise<void>>();

const refreshSession = (): Promise<void> => {
  refreshRequest ??= api
    .post("/api/auth/refresh")
    .then(() => undefined)
    .finally(() => {
      refreshRequest = null;
    });

  return refreshRequest;
};

const verifyEmail = (token: string): Promise<void> => {
  const pendingRequest = verificationRequests.get(token);
  if (pendingRequest) return pendingRequest;

  const request = api
    .get("/api/auth/verify-email", { params: { token } })
    .then(() => undefined)
    .finally(() => {
      verificationRequests.delete(token);
    });

  verificationRequests.set(token, request);
  return request;
};

const endpointsWithoutRefresh = [
  "/api/auth/register",
  "/api/auth/verify-email",
  "/api/auth/resend-verification",
  "/api/auth/login",
  "/api/auth/verify-login-otp",
  "/api/auth/refresh",
];

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const config = error.config as RetriableRequestConfig | undefined;
    const requestUrl = config?.url ?? "";
    const shouldSkipRefresh = endpointsWithoutRefresh.some((endpoint) =>
      requestUrl.startsWith(endpoint),
    );

    if (
      error.response?.status !== 401 ||
      !config ||
      config.authRetry ||
      shouldSkipRefresh
    ) {
      return Promise.reject(error);
    }

    config.authRetry = true;

    try {
      await refreshSession();
      return await api.request(config);
    } catch (refreshError) {
      return Promise.reject(refreshError);
    }
  },
);

export const authApi = {
  register: async (input: RegisterInput): Promise<void> => {
    await api.post("/api/auth/register", input);
  },
  verifyEmail,
  resendVerification: async (email: string): Promise<void> => {
    await api.post("/api/auth/resend-verification", { email });
  },
  requestLoginOtp: async (input: {
    email: string;
    password: string;
  }): Promise<{ userId: string }> => {
    const response = await api.post<{ data: { userId: string } }>(
      "/api/auth/login",
      input,
    );
    return response.data.data;
  },
  verifyLoginOtp: async (input: {
    userId: string;
    otp: string;
  }): Promise<{ user: AuthUser }> => {
    const response = await api.post<{ data: { user: AuthUser } }>(
      "/api/auth/verify-login-otp",
      input,
    );
    return response.data.data;
  },
  refresh: async (): Promise<void> => {
    await refreshSession();
  },
  logout: async (): Promise<void> => {
    await api.post("/api/auth/logout");
  },
};

export const getApiErrorMessage = (
  error: unknown,
  fallback: string,
): string => {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return (
      error.response?.data?.error?.message ??
      error.response?.data?.message ??
      fallback
    );
  }

  return error instanceof Error ? error.message : fallback;
};
