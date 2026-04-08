const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

export async function loginAdmin(credentials: LoginCredentials): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE}/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error((data as { message?: string }).message ?? "Credenciales inválidas");
  }

  return res.json() as Promise<AuthResponse>;
}

export function getToken(): string | null {
  return localStorage.getItem("admin_token");
}

export function saveToken(token: string): void {
  localStorage.setItem("admin_token", token);
}

export function clearToken(): void {
  localStorage.removeItem("admin_token");
}

export function isAuthenticated(): boolean {
  return getToken() !== null;
}
