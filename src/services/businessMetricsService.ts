const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function getToken(): string | null {
  return localStorage.getItem("admin_token");
}

export interface OrdersMetrics {
  totalOrders: number;
  ordersByStatus: { status: string; count: number }[];
  totalRevenue: number;
  dailyOrders: { date: string; count: number }[];
  dailyRevenue: { date: string; amount: number }[];
  topProducts: { productId: number; productName: string; totalQuantity: number; totalAmount: number }[];
}

export interface UsersMetrics {
  totalUsers: number;
  newUsersInPeriod: number;
  dailyRegistrations: { date: string; count: number }[];
}

export interface CategoryMetric {
  category: string;
  ordersCount: number;
  revenue: number;
}

export async function fetchOrdersMetrics(days: number): Promise<OrdersMetrics> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/admin/metrics/orders?days=${days}`, {
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error(`Error fetching orders metrics: ${res.status}`);
  return res.json();
}

export async function fetchUsersMetrics(days: number): Promise<UsersMetrics> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/admin/metrics/users?days=${days}`, {
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error(`Error fetching users metrics: ${res.status}`);
  return res.json();
}

export async function fetchCategoryMetrics(days: number): Promise<CategoryMetric[]> {
  const token = getToken();
  const res = await fetch(`${API_BASE}/admin/metrics/categories?days=${days}`, {
    headers: {
      "Authorization": `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error(`Error fetching category metrics: ${res.status}`);
  return res.json();
}


const STATUS_LABELS_ES: Record<string, string> = {
  PENDING_PAYMENT: "Pago pendiente",
  CONFIRMED: "Confirmadas",
  IN_PREPARATION: "En preparación",
  SHIPPED: "Enviadas",
  DELIVERED: "Entregadas",
  PAYMENT_REJECTED: "Pago rechazado",
  CANCELLED: "Canceladas",
  REFUND_IN_PROGRESS: "Reembolso en curso",
  REFUND_PROCESSED: "Reembolsadas",
};

export function exportMetricsToCsv(
  ordersData: OrdersMetrics | null,
  usersData: UsersMetrics | null,
  categoryData: CategoryMetric[] | null,
  days: number,
): void {
  const rows: string[] = [];

  const line = (...cols: (string | number)[]) =>
    rows.push(cols.map(c => `"${String(c).replace(/"/g, '""')}"`).join(","));

  const section = (title: string) => {
    rows.push("");
    rows.push(`"${title}"`);
  };

  section(`RESUMEN - Últimos ${days} días`);
  line("Campo", "Valor");
  if (ordersData) {
    const avgTicket = ordersData.totalOrders > 0
      ? (ordersData.totalRevenue / ordersData.totalOrders).toFixed(2)
      : "0.00";
    const cancelledCount = ordersData.ordersByStatus
      .filter(s => ["CANCELLED", "PAYMENT_REJECTED"].includes(s.status))
      .reduce((sum, s) => sum + s.count, 0);
    const cancellationRate = ordersData.totalOrders > 0
      ? ((cancelledCount / ordersData.totalOrders) * 100).toFixed(1)
      : "0.0";
    line("Órdenes totales", ordersData.totalOrders);
    line("Monto transaccionado", ordersData.totalRevenue);
    line("Ticket promedio", avgTicket);
    line("Tasa de cancelación", `${cancellationRate}%`);
  }
  if (usersData) {
    line("Usuarios registrados", usersData.totalUsers);
    line("Usuarios nuevos en el período", usersData.newUsersInPeriod);
  }

  if (ordersData?.dailyOrders.length) {
    section("ÓRDENES POR DÍA");
    line("Fecha", "Cantidad");
    ordersData.dailyOrders.forEach(d => line(d.date, d.count));
  }

  if (ordersData?.ordersByStatus.length) {
    section("ESTADOS DE ÓRDENES");
    line("Estado", "Cantidad");
    ordersData.ordersByStatus.forEach(s =>
      line(STATUS_LABELS_ES[s.status] ?? s.status, s.count),
    );
  }

  if (ordersData?.dailyRevenue.length) {
    section("MONTO TRANSACCIONADO POR DÍA");
    line("Fecha", "Monto");
    ordersData.dailyRevenue.forEach(d => line(d.date, d.amount));
  }

  if (ordersData?.topProducts.length) {
    section("PRODUCTOS MÁS VENDIDOS");
    line("Posición", "Producto", "Unidades vendidas", "Monto");
    ordersData.topProducts.forEach((p, i) =>
      line(i + 1, p.productName, p.totalQuantity, p.totalAmount),
    );
  }

  if (usersData?.dailyRegistrations.length) {
    section("REGISTROS DE USUARIOS POR DÍA");
    line("Fecha", "Nuevos usuarios");
    usersData.dailyRegistrations.forEach(d => line(d.date, d.count));
  }

  if (categoryData?.length) {
    section("VENTAS POR CATEGORÍA");
    line("Categoría", "Órdenes", "Monto");
    categoryData.forEach(c => line(c.category, c.ordersCount, c.revenue));
  }

  const bom = "\uFEFF"; // hace que Excel abra el UTF-8 bien
  const blob = new Blob([bom + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `metricas-${days}dias-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}