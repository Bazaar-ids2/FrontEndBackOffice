import { getToken } from "@/services/authService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export interface Product {
  id: string;
  nombre: string;
  vendedor: string;
  precio: string;
  estado: "Activo" | "Sin stock" | "Deshabilitado";
}

export interface GetProductsResponse {
  products: Product[];
  total: number;
  page: number;
  totalPages: number;
}

export async function getProducts(params: {
  page?: number;
  limit?: number;
}): Promise<GetProductsResponse> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 13),
  });

  const res = await fetch(`${API_BASE}/admin/products?${query}`, {
    headers: authHeaders(),
  });

  if (!res.ok) throw new Error("Error al obtener productos");
  return res.json() as Promise<GetProductsResponse>;
}

export async function disableProduct(productId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/products/${productId}/disable`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al deshabilitar producto");
}

export async function enableProduct(productId: string): Promise<void> {
  const res = await fetch(`${API_BASE}/admin/products/${productId}/enable`, {
    method: "POST",
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Error al habilitar producto");
}
