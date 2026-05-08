import { getToken } from "@/services/authService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}`, "x-user-id": token } : {}),
  };
}

export interface User {
  id: string;
  email: string;
  nombre: string;
  fecha: string;
  estado: "Activo" | "Bloqueado";
  esAdmin?: boolean;
}

export interface GetUsersResponse {
  users: User[];
  total: number;
  page: number;
  totalPages: number;
}

export async function getUsers(params: {
  page?: number;
  limit?: number;
  search?: string;
  filter?: string;
}): Promise<GetUsersResponse> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 11),
    ...(params.search ? { search: params.search } : {}),
    ...(params.filter ? { filter: params.filter } : {}),
  });

  const res = await fetch(`${API_BASE}/admin/users?${query}`, {
    headers: authHeaders(),
  });

  if (!res.ok) throw new Error("Error al obtener usuarios");
  return res.json() as Promise<GetUsersResponse>;
}

export async function blockUser(userId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/block`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al bloquear usuario");
}

export async function unblockUser(userId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/unblock`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al desbloquear usuario");
}

export async function promoteUser(userId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/promote`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al promover usuario");
  return res.json();
}

export async function demoteUser(userId: string): Promise<any> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/demote`, {
    method: "PATCH",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al degradar usuario");
  return res.json();
}
