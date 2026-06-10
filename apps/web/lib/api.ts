export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export async function api<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token) {
    (headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const payload = data as { message?: string | string[] };
    const message = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message || 'Error en la solicitud';
    throw new Error(message);
  }
  return data as T;
}

export function saveAdminToken(token: string) {
  if (typeof window !== 'undefined') localStorage.setItem('adminToken', token);
}

export function getAdminToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('adminToken');
}

export function clearAdminToken() {
  if (typeof window !== 'undefined') localStorage.removeItem('adminToken');
}
