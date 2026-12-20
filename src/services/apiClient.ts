export const API_BASE =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api/v1';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

export function triggerUnauthorizedHandler() {
  if (unauthorizedHandler) {
    unauthorizedHandler();
  }
}

export interface ApiRequestOptions extends RequestInit {
  skipUnauthorizedHandler?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { skipUnauthorizedHandler = false, headers, body, ...rest } = options;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE}${normalizedPath}`;

  const mergedHeaders = new Headers(headers);
  if (!mergedHeaders.has('Accept')) {
    mergedHeaders.set('Accept', 'application/json');
  }
  if (body && !(body instanceof FormData) && !mergedHeaders.has('Content-Type')) {
    mergedHeaders.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    credentials: 'include',
    headers: mergedHeaders,
    body,
    ...rest,
  });

  if (response.status === 401 && !skipUnauthorizedHandler) {
    triggerUnauthorizedHandler();
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    let message = `Request failed (HTTP ${response.status})`;
    let code = 'HTTP_ERROR';
    let details: unknown;

    if (isJson) {
      try {
        const payload = (await response.json()) as {
          error?: { code?: string; message?: string; details?: unknown };
          message?: string;
        };
        if (payload?.error?.message) {
          message = payload.error.message;
          code = payload.error.code || code;
          details = payload.error.details;
        } else if (payload?.message) {
          message = payload.message;
        }
      } catch {
        // Fallback to HTTP status message
      }
    }

    throw new ApiError(message, response.status, code, details);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  if (!isJson) {
    return (await response.text()) as unknown as T;
  }

  return (await response.json()) as T;
}
