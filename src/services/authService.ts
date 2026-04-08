export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

export async function loginAdmin(credentials: LoginCredentials): Promise<AuthResponse> {
  const email = credentials.email.trim();
  const password = credentials.password.trim();

  if (!email || !password) {
    throw new Error("Completá todos los campos");
  }

  // Mock de autenticación: permite ingresar con cualquier email/contraseña.
  return {
    token: `mock-admin-token-${Date.now()}`,
  };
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
