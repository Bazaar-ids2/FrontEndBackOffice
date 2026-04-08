import { getToken } from "@/services/authService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export type OrderStatus =
  | "Pendiente de pago"
  | "Confirmada"
  | "En preparación"
  | "Enviada"
  | "Entregada"
  | "Pago rechazado"
  | "Cancelada"
  | "Reembolso en proceso"
  | "Reembolso completado";

export interface Order {
  id: string;
  comprador: string;
  fecha: string;
  estado: OrderStatus;
  monto: string;
}

export interface GetOrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  totalPages: number;
}

export async function getOrders(params: {
  page?: number;
  limit?: number;
  estado?: string;
}): Promise<GetOrdersResponse> {
  const query = new URLSearchParams({
    page: String(params.page ?? 1),
    limit: String(params.limit ?? 11),
    ...(params.estado ? { estado: params.estado } : {}),
  });

  const res = await fetch(`${API_BASE}/admin/orders?${query}`, {
    headers: authHeaders(),
  });

  if (!res.ok) throw new Error("Error al obtener órdenes");
  return res.json() as Promise<GetOrdersResponse>;
}

export interface OrderDetail extends Order {
  vendedor: string;
  direccionEntrega: string;
  items: { nombre: string; cantidad: number; precioUnitario: string }[];
}

export async function getOrderById(orderId: string): Promise<OrderDetail> {
  const res = await fetch(`${API_BASE}/admin/orders/${orderId}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Orden no encontrada");
  return res.json() as Promise<OrderDetail>;
}
