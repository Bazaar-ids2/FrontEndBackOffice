export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function createMockToken(email: string): string {
  const header = btoa(JSON.stringify({ alg: "none", typ: "JWT" }));
  const payload = btoa(JSON.stringify({ sub: email, email }));
  return `${header}.${payload}.mock`;
}

export async function loginAdmin(credentials: LoginCredentials): Promise<AuthResponse> {
  const email = credentials.email.trim();
  const password = credentials.password.trim();

  if (!email || !password) {
    throw new Error("Completá todos los campos");
  }

  if (import.meta.env.DEV && email === "admin" && password === "admin") {
    return { token: createMockToken(email) };
  }

  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    let errMsg = "Usuario o contraseña incorrectos";
    try {
      const errJson = await res.json();
      if (errJson.detail && Array.isArray(errJson.detail)) {
        errMsg = errJson.detail.map((d: any) => d.msg).join(", ");
      } else if (errJson.message || errJson.detail) {
        errMsg = errJson.message || errJson.detail;
      }
    } catch (e) {
      // Si no es JSON, mantenemos el mensaje por defecto
    }

    if (typeof errMsg === "string" && (errMsg.toLowerCase().includes("block") || errMsg.toLowerCase().includes("suspend"))) {
      errMsg = "Tu cuenta se encuentra suspendida. Contacta a soporte.";
    }

    throw new Error(errMsg);
  }

  const data = await res.json();

  if (!data.access_token) {
    throw new Error("Respuesta inválida del servidor");
  }

  return {
    token: data.access_token,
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

export function getCurrentUserEmail(): string | null {
  const token = getToken();
  if (!token) return null;
  try {
    const payloadBase64 = token.split(".")[1];
    const decodedJson = atob(payloadBase64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(decodedJson);
    return payload.sub || payload.email || null;
  } catch (e) {
    return null;
  }
}

/**
 * Extrae el ID numérico del usuario desde el JWT.
 * Prueba los campos más comunes que usan los backends Python/FastAPI: id, user_id, sub (si es numérico).
 * Devuelve el ID como string (requerido por el header x-user-id), o null si no se encuentra.
 */
export function getCurrentUserId(): string | null {
  const token = getToken();
  if (!token) return null;
  try {
    const payloadBase64 = token.split(".")[1];
    const decodedJson = atob(payloadBase64.replace(/-/g, "+").replace(/_/g, "/"));
    const payload = JSON.parse(decodedJson);
    // Intentamos los campos más comunes en orden de prioridad
    const candidate = payload.id ?? payload.user_id ?? payload.sub ?? null;
    if (candidate === null || candidate === undefined) return null;
    const asStr = String(candidate);
    // Solo devolvemos si es un valor numérico (el header x-user-id espera un número)
    return /^\d+$/.test(asStr) ? asStr : null;
  } catch (e) {
    return null;
  }
}
