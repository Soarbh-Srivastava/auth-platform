export type AppError = {
  readonly statusCode: number;
  readonly code: string;
  readonly message: string;
};

export const createAppError = (
  statusCode: number,
  code: string,
  message: string,
): AppError => ({
  statusCode,
  code,
  message,
});

export const isAppError = (error: unknown): error is AppError => {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const value = error as Record<string, unknown>;

  return (
    typeof value.statusCode === "number" &&
    typeof value.code === "string" &&
    typeof value.message === "string"
  );
};
