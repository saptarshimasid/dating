'use client';

// Default to same-origin `/api/v1` so Vercel serverless & local single-origin work automatically.
// Override with NEXT_PUBLIC_API_URL when pointing to a dedicated NestJS backend.
export const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || '/api/v1';

// Empty by default so Vercel serverless deployments do not spam failed localhost WebSocket connects.
export const WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL || '';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem('vybeme_auth');
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { accessToken?: string };
    return parsed.accessToken || null;
  } catch {
    return null;
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const token = options.token !== undefined ? options.token : getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (Array.isArray(json?.message) ? json.message[0] : json?.message) ||
      json?.error?.message ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status);
  }
  return (json?.data !== undefined ? json.data : json) as T;
}
