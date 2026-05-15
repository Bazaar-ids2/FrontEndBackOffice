import { getToken, getCurrentUserId } from "@/services/authService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  const userId = getCurrentUserId();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (userId) headers["x-user-id"] = userId;
  return headers;
}

// Para PATCH sin body: NO enviamos Content-Type para evitar que el gateway
// rechace la request por tener Content-Type: application/json con body vacío
function authHeadersNoBody(): Record<string, string> {
  const token = getToken();
  const userId = getCurrentUserId();
  const headers: Record<string, string> = {};
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (userId) headers["x-user-id"] = userId;
  return headers;
}

export interface BackendUser {
  id: number;
  name: string;
  email: string;
  is_admin: boolean;
  is_blocked: boolean;
}

export interface User {
  id: string;
  email: string;
  nombre: string;
  fecha: string;
  estado: "Activo" | "Bloqueado";
  esAdmin: boolean;
}

// Mapea la respuesta del backend al formato que necesita nuestro front
function mapBackendUserToFront(u: any): User {
  // Format date string gracefully if present
  let formattedDate = u.createdAt ?? u.created_at ?? "Sin fecha";
  if (formattedDate !== "Sin fecha" && formattedDate.includes("T")) {
    const d = new Date(formattedDate);
    formattedDate = d.toLocaleDateString("es-AR");
  } else if (formattedDate === "Sin fecha") {
    // Some backends might not return it
    formattedDate = new Date().toLocaleDateString("es-AR");
  }

  return {
    id: String(u.id),
    email: u.email,
    nombre: u.name ?? u.nombre ?? u.email,
    fecha: formattedDate,
    estado: u.is_blocked || u.isBlocked ? "Bloqueado" : "Activo",
    esAdmin: u.is_admin || u.isAdmin || false,
  };
}

export async function getUsers(): Promise<User[]> {
  const res = await fetch(`${API_BASE}/admin/users`, {
    headers: authHeaders(),
  });

  if (!res.ok) {
    throw new Error("Error al obtener usuarios");
  }

  const data: BackendUser[] = await res.json();
  return data.map(mapBackendUserToFront);
}

// Extrae un mensaje de error legible de la respuesta del backend
async function extractErrorMessage(res: Response, defaultMsg: string): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return defaultMsg;
    const json = JSON.parse(text);
    // Errores de cascade entre microservicios (502 + Products/Orders service error)
    const rawMsg: string = json.message || json.detail || json.error || "";
    if (typeof rawMsg === "string" && rawMsg.toLowerCase().includes("service error")) {
      return "Error temporal del servidor. Por favor intentá nuevamente en unos segundos.";
    }
    if (json.detail && Array.isArray(json.detail)) {
      return json.detail.map((d: any) => d.msg ?? d).join(", ");
    }
    return rawMsg || defaultMsg;
  } catch {
    return defaultMsg;
  }
}

// Parsea la respuesta JSON con soporte para 204 No Content
async function parseJsonOrNull<T>(res: Response): Promise<T | null> {
  if (res.status === 204) return null;
  const text = await res.text();
  if (!text) return null;
  return JSON.parse(text) as T;
}

export async function blockUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/block`, {
    method: "PATCH",
    headers: authHeadersNoBody(),
  });
  if (!res.ok) throw new Error(await extractErrorMessage(res, "No se pudo bloquear al usuario"));
  const data = await parseJsonOrNull<BackendUser>(res);
  return data ? mapBackendUserToFront(data) : { id: userId, email: "", nombre: "", fecha: "", estado: "Bloqueado", esAdmin: false };
}

export async function unblockUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/unblock`, {
    method: "PATCH",
    headers: authHeadersNoBody(),
  });
  if (!res.ok) throw new Error(await extractErrorMessage(res, "No se pudo desbloquear al usuario"));
  const data = await parseJsonOrNull<BackendUser>(res);
  return data ? mapBackendUserToFront(data) : { id: userId, email: "", nombre: "", fecha: "", estado: "Activo", esAdmin: false };
}

export async function promoteUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/promote`, {
    method: "PATCH",
    headers: authHeadersNoBody(),
  });
  if (!res.ok) throw new Error(await extractErrorMessage(res, "No se pudo promover al usuario"));
  const data = await parseJsonOrNull<BackendUser>(res);
  return data ? mapBackendUserToFront(data) : { id: userId, email: "", nombre: "", fecha: "", estado: "Activo", esAdmin: true };
}

export async function demoteUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/demote`, {
    method: "PATCH",
    headers: authHeadersNoBody(),
  });
  if (!res.ok) throw new Error(await extractErrorMessage(res, "No se pudo quitar los permisos"));
  const data = await parseJsonOrNull<BackendUser>(res);
  return data ? mapBackendUserToFront(data) : { id: userId, email: "", nombre: "", fecha: "", estado: "Activo", esAdmin: false };
}
