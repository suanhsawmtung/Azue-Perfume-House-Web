export interface ApiErrorResponse {
  status?: unknown;
  data?: { message?: unknown };
}

export function getApiErrorResponse(error: unknown): ApiErrorResponse | null {
  if (typeof error !== "object" || error === null) return null;
  const response = (error as { response?: unknown }).response;
  if (typeof response !== "object" || response === null) return null;
  return response as ApiErrorResponse;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const response = getApiErrorResponse(error);
  const message = response?.data?.message;
  if (typeof message === "string" && message) return message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getApiErrorStatus(error: unknown): unknown {
  return getApiErrorResponse(error)?.status;
}
