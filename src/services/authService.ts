export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

export async function loginAdmin(credentials: LoginCredentials): Promise<AuthResponse> {
  const username = credentials.email.trim();
  const password = credentials.password.trim();

  if (!username || !password) {
    throw new Error("Completá todos los campos");
  }

  // Credenciales hardcodeadas de administrador
  if (username !== "admin" || password !== "admin") {
    // Simula latencia de red
    await new Promise((r) => setTimeout(r, 600));
    throw new Error("Usuario o contraseña incorrectos");
  }

  await new Promise((r) => setTimeout(r, 600));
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
