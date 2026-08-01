import { LOCAL_STORAGE_KEYS } from '@/apps/config';
import ENV from '@/utils/env.utils';

/** Error carrying the API's status code and field-level detail. */
export class ApiError extends Error {
  readonly status: number;
  readonly errors: ApiFieldError[];

  constructor(message: string, status: number, errors: ApiFieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  /** `"Title must be at least 3 characters, Value is required"` */
  get detail(): string {
    return this.errors.length > 0
      ? this.errors.map((error) => error.message).join(', ')
      : this.message;
  }
}

// --- token storage ---------------------------------------------------------

export const tokenStorage = {
  getAccess: () => globalThis.localStorage?.getItem(LOCAL_STORAGE_KEYS.accessToken) ?? null,
  getRefresh: () => globalThis.localStorage?.getItem(LOCAL_STORAGE_KEYS.refreshToken) ?? null,

  save(auth: AuthResponse) {
    localStorage.setItem(LOCAL_STORAGE_KEYS.accessToken, auth.accessToken);
    localStorage.setItem(LOCAL_STORAGE_KEYS.refreshToken, auth.refreshToken);
    localStorage.setItem(LOCAL_STORAGE_KEYS.user, JSON.stringify(auth.user));
  },

  clear() {
    localStorage.removeItem(LOCAL_STORAGE_KEYS.accessToken);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.refreshToken);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.user);
  },
};

// --- request plumbing ------------------------------------------------------

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /** A plain object is JSON-encoded; FormData is sent as multipart. */
  body?: unknown;
  params?: Record<string, QueryValue>;
  /** Send the access token. Default true. */
  auth?: boolean;
  /** Attempt a token refresh on 401. Default true. */
  allowRefresh?: boolean;
}

function buildUrl(path: string, params?: Record<string, QueryValue>): string {
  // API_ENDPOINT already ends in `/api`; `path` starts with `/`.
  const url = new URL(`${ENV.API_ENDPOINT}${path}`);

  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, String(value));
    }
  }

  return url.href;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }

  try {
    return await response.json();
  } catch {
    // A proxy error page or a dropped connection — no JSON to read.
    return null;
  }
}

/**
 * Only one refresh runs at a time. Without this, a page that fires several
 * requests in parallel would send several refresh calls the moment the access
 * token expires, and all but one would race.
 */
let refreshInFlight: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refreshToken = tokenStorage.getRefresh();

  if (!refreshToken) {
    return false;
  }

  try {
    const response = await fetch(buildUrl('/auth/refresh-token'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!response.ok) {
      tokenStorage.clear();
      return false;
    }

    const payload = (await response.json()) as ApiResponse<AuthResponse>;
    tokenStorage.save(payload.data);

    return true;
  } catch {
    return false;
  }
}

function ensureRefresh(): Promise<boolean> {
  refreshInFlight ??= refreshTokens().finally(() => {
    refreshInFlight = null;
  });

  return refreshInFlight;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, params, auth = true, allowRefresh = true } = options;

  const isFormData = body instanceof FormData;
  const headers: Record<string, string> = {};

  // FormData must set its own Content-Type so the multipart boundary is
  // included — setting it by hand breaks the upload.
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = tokenStorage.getAccess();

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response: Response;

  try {
    let payloadBody: BodyInit | undefined;

    if (body !== undefined) {
      payloadBody = isFormData ? (body as FormData) : JSON.stringify(body);
    }

    response = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: payloadBody,
    });
  } catch {
    // fetch only rejects on network-level failure, never on an HTTP error code.
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  // An expired access token: refresh once, then replay the original request.
  if (response.status === 401 && auth && allowRefresh && tokenStorage.getRefresh()) {
    const refreshed = await ensureRefresh();

    if (refreshed) {
      return request<T>(path, { ...options, allowRefresh: false });
    }
  }

  const payload = await parseBody(response);

  if (!response.ok) {
    const error = payload as ApiErrorBody | null;

    throw new ApiError(
      error?.message ?? `Request failed with status ${response.status}`,
      response.status,
      error?.errors ?? []
    );
  }

  return payload as T;
}

export const apiClient = {
  get: <T>(path: string, params?: Record<string, QueryValue>) =>
    request<T>(path, { method: 'GET', params }),

  post: <T>(path: string, body?: unknown, options?: Partial<RequestOptions>) =>
    request<T>(path, { ...options, method: 'POST', body }),

  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),

  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};
