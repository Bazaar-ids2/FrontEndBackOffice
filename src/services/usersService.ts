import { getToken } from "@/services/authService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    // Para simplificar, enviamos el x-user-id como "1" para evitar errores si el token es muy largo o no numérico.
    // Opcionalmente se puede enviar el token real si el backend lo permite como string arbitrario.
    ...(token ? { "x-user-id": "1", "Authorization": `Bearer ${token}` } : {}),
  };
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

export async function blockUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/block`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al bloquear usuario");
  const data: BackendUser = await res.json();
  return mapBackendUserToFront(data);
}

export async function unblockUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/unblock`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al desbloquear usuario");
  const data: BackendUser = await res.json();
  return mapBackendUserToFront(data);
}

export async function promoteUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/promote`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al promover usuario");
  const data: BackendUser = await res.json();
  return mapBackendUserToFront(data);
}

export async function demoteUser(userId: string): Promise<User> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/demote`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al degradar usuario");
  const data: BackendUser = await res.json();
  return mapBackendUserToFront(data);
}
