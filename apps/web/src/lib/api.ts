import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from '@jos-sg/contract';
import { env } from './env';
import { endSession, getAccessToken, getRefreshToken, setTokens } from './auth';
import type { ApiErrorBody, Tokens } from './types';

/**
 * Typed API client. Paths, query parameters, bodies and responses all come
 * from the contract, so a wrong field is a TypeScript error.
 *
 * @example
 * const { data, error } = await api.GET('/units/{id}', { params: { path: { id } } });
 */
export const api = createClient<paths>({ baseUrl: env.apiBaseUrl });

// Calls that must never trigger a token refresh.
const NO_REFRESH = new Set(['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout']);

// A copy of each request, kept until its response arrives, so it can be sent
// again after a refresh. The original body is already used by then.
const pendingCopies = new Map<string, Request>();

// When several requests get 401 at the same time, they share one refresh.
let refreshInFlight: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return false;
  try {
    const response = await fetch(`${env.apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!response.ok) return false;
    setTokens((await response.json()) as Tokens);
    return true;
  } catch {
    return false;
  }
}

function refreshOnce() {
  refreshInFlight ??= refreshTokens().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

const authMiddleware: Middleware = {
  onRequest({ request, id, schemaPath }) {
    const token = getAccessToken();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    if (!NO_REFRESH.has(schemaPath)) pendingCopies.set(id, request.clone());
    return request;
  },
  async onResponse({ response, id }) {
    const copy = pendingCopies.get(id);
    pendingCopies.delete(id);
    // The contract says: on 401, refresh once, then log out.
    if (response.status !== 401 || !copy) return response;
    if (!(await refreshOnce())) {
      endSession();
      return response;
    }
    copy.headers.set('Authorization', `Bearer ${getAccessToken()}`);
    return fetch(copy);
  },
  onError({ id }) {
    pendingCopies.delete(id);
  },
};

api.use(authMiddleware);

/** An API error with the contract's error shape. TanStack Query receives it as `error`. */
export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = 'ApiError';
    this.status = status;
    this.body = body;
  }

  /** Field errors keyed by field name, for forms. */
  get fieldErrors(): Record<string, string> {
    return Object.fromEntries((this.body.details ?? []).map((d) => [d.field, d.message]));
  }
}

function toErrorBody(status: number, error: unknown): ApiErrorBody {
  if (error && typeof error === 'object' && 'message' in error && 'error' in error) {
    return error as ApiErrorBody;
  }
  return { statusCode: status, error: 'INTERNAL_ERROR', message: 'Something went wrong. Try again.' };
}

/**
 * Turns an openapi-fetch result into data, or throws ApiError.
 * Use it in TanStack Query functions.
 *
 * @example
 * useQuery({ queryKey: ['unit', id], queryFn: () => unwrap(api.GET('/units/{id}', { params: { path: { id } } })) });
 */
export async function unwrap<T>(
  call: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await call;
  if (!response.ok) throw new ApiError(response.status, toErrorBody(response.status, error));
  return data as T;
}
