import {
  getClientContextHeaders,
  initClientContext,
  refreshOptionalLocation,
} from './clientContext';

let memberToken: string | null = null;
let adminToken: string | null = null;

if (typeof window !== 'undefined') {
  initClientContext();
}

export function getMemberToken(): string | null {
  return memberToken;
}

export function setMemberToken(token: string | null): void {
  memberToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

export async function apiFetch<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    auth?: 'none' | 'member' | 'admin';
  } = {}
): Promise<T> {
  const { method = 'GET', body, auth = 'none' } = options;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth === 'member' && memberToken) {
    headers['Authorization'] = `Bearer ${memberToken}`;
  } else if (auth === 'admin' && adminToken) {
    headers['Authorization'] = `Bearer ${adminToken}`;
  }
  if (method !== 'GET') {
    if (path.startsWith('/api/auth/')) {
      refreshOptionalLocation();
    }
    Object.assign(headers, getClientContextHeaders());
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!res.ok) {
    const msg =
      parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
        ? (parsed as { error: string }).error
        : `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, parsed);
  }

  return parsed as T;
}
