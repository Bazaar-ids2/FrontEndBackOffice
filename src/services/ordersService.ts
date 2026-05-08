import { getToken } from "@/services/authService";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function authHeaders(): Record<string, string> {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { "X-User-Role": "ADMIN", "Authorization": `Bearer ${token}` } : {}),
  };
}

export type BackendOrderStatus = 
  | "PENDING_PAYMENT" | "CONFIRMED" | "IN_PREPARATION" | "SHIPPED"
  | "DELIVERED" | "PAYMENT_REJECTED" | "CANCELLED"
  | "REFUND_IN_PROGRESS" | "REFUND_PROCESSED";

export type OrderStatus =
  | "Pendiente de pago" | "Confirmada" | "En preparación" | "Enviada"
  | "Entregada" | "Pago rechazado" | "Cancelada"
  | "Reembolso en proceso" | "Reembolso completado";

export const ORDER_STATUS_MAP: Record<BackendOrderStatus, OrderStatus> = {
  "PENDING_PAYMENT": "Pendiente de pago",
  "CONFIRMED": "Confirmada",
  "IN_PREPARATION": "En preparación",
  "SHIPPED": "Enviada",
  "DELIVERED": "Entregada",
  "PAYMENT_REJECTED": "Pago rechazado",
  "CANCELLED": "Cancelada",
  "REFUND_IN_PROGRESS": "Reembolso en proceso",
  "REFUND_PROCESSED": "Reembolso completado",
};

export const REVERSE_ORDER_STATUS_MAP: Record<OrderStatus, BackendOrderStatus> = Object.entries(ORDER_STATUS_MAP).reduce(
  (acc, [backend, front]) => {
    acc[front as OrderStatus] = backend as BackendOrderStatus;
    return acc;
  },
  {} as Record<OrderStatus, BackendOrderStatus>
);

export interface BackendOrder {
  id: string | number;
  buyer_email?: string;
  user_email?: string;
  date?: string;
  created_at?: string;
  status: BackendOrderStatus;
  total_amount: number;
}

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
  estado?: OrderStatus;
}): Promise<GetOrdersResponse> {
  
  const page = Math.max(0, (params.page ?? 1) - 1);
  const size = params.limit ?? 10;
  
  const queryParams = new URLSearchParams({
    page: String(page),
    size: String(size),
  });

  if (params.estado) {
    queryParams.append("status", REVERSE_ORDER_STATUS_MAP[params.estado] || "PENDING_PAYMENT");
  }

  const url = `${API_BASE}/orders/admin?${queryParams}`;
  const res = await fetch(url, { headers: authHeaders() });

  if (!res.ok) {
    let errMsg = "Error al obtener órdenes";
    try {
      const errJson = await res.json();
      errMsg = errJson.message || errJson.detail || JSON.stringify(errJson);
    } catch (e) {
      errMsg = `Status ${res.status}: Error al obtener órdenes`;
    }
    throw new Error(errMsg);
  }
  
  const data = await res.json();
  
  let rawOrders: BackendOrder[] = [];
  let totalElements = 0;
  
  if (Array.isArray(data)) {
    rawOrders = data;
    totalElements = data.length;
  } else if (data && Array.isArray(data.content)) {
    rawOrders = data.content;
    totalElements = data.totalElements ?? data.content.length;
  } else if (data && Array.isArray(data.items)) {
    rawOrders = data.items;
    totalElements = data.total ?? data.items.length;
  }

  const mappedOrders: Order[] = rawOrders.map((o: any) => {
    // Format date string gracefully
    let formattedDate = o.createdAt ?? o.fecha ?? new Date().toLocaleDateString("es-AR");
    if (o.createdAt && o.createdAt.includes("T")) {
      const d = new Date(o.createdAt);
      formattedDate = d.toLocaleDateString("es-AR") + " " + d.toLocaleTimeString("es-AR", {hour: '2-digit', minute:'2-digit'});
    }

    return {
      id: String(o.id ?? "N/A"),
      comprador: o.buyerName ?? o.buyer_email ?? o.email ?? "Sin comprador",
      fecha: formattedDate,
      estado: ORDER_STATUS_MAP[o.status as BackendOrderStatus] ?? o.status ?? "Pendiente de pago",
      monto: `$${Number(o.totalAmount ?? o.total_amount ?? 0).toLocaleString("es-AR")}`,
    };
  });

  return {
    orders: mappedOrders,
    total: totalElements,
    page: (params.page ?? 1),
    totalPages: Math.max(1, Math.ceil(totalElements / size)),
  };
}

export interface OrderDetail extends Order {
  vendedor: string;
  direccionEntrega: string;
  items: { nombre: string; cantidad: number; precioUnitario: string }[];
}

export async function getOrderById(orderId: string): Promise<OrderDetail> {
  const res = await fetch(`${API_BASE}/orders/admin/${orderId}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error("Orden no encontrada");
  
  const data = await res.json();
  return {
    id: String(data.id),
    comprador: data.buyer_email ?? "Sin comprador",
    fecha: data.date ?? new Date().toLocaleDateString("es-AR"),
    estado: ORDER_STATUS_MAP[data.status as BackendOrderStatus] ?? "Pendiente de pago",
    monto: `$${Number(data.total_amount || 0).toLocaleString("es-AR")}`,
    vendedor: data.seller_email ?? "Sin vendedor",
    direccionEntrega: data.shipping_address ?? "Sin dirección",
    items: (data.items || []).map((i: any) => ({
      nombre: i.name ?? "Producto",
      cantidad: i.quantity ?? 1,
      precioUnitario: `$${Number(i.unit_price || 0).toLocaleString("es-AR")}`
    }))
  };
}
