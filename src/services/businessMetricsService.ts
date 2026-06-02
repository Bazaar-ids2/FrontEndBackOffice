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
