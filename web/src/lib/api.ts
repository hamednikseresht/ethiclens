/**
 * Browser API client for the Express backend.
 *
 * Express authenticates with a session cookie and guards every mutating
 * request with a double-submit CSRF token. The token is fetched once from
 * /api/auth/me and refreshed whenever a response carries a new one, because
 * logging in regenerates the session and therefore the token.
 */

let csrf: string | null = null;

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && csrf) headers['X-CSRF-Token'] = csrf;

  const res = await fetch(path, {
    method,
    headers,
    credentials: 'same-origin',
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* non-JSON response */
  }
  if (data?.csrf) csrf = data.csrf;

  if (!res.ok) throw new ApiError(data?.error || `خطای ${res.status}`, res.status, data?.code);
  return data as T;
}

export const api = {
  get: <T = any>(p: string) => request<T>(p),
  post: <T = any>(p: string, body?: unknown) => request<T>(p, 'POST', body ?? {}),
};

export type SessionInfo = {
  user: { id: number; name: string; role: string } | null;
  settings?: { allowRegistration?: boolean; signupCode?: boolean; passwordReset?: boolean };
};
