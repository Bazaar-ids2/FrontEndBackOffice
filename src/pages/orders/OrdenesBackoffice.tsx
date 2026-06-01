import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { getOrders, Order, OrderStatus } from "@/services/ordersService";

// ─── Constants & Utils ────────────────────────────────────────────────────────
const ORDER_STATES: OrderStatus[] = [
  "Pendiente de pago", "Confirmada", "En preparación", "Enviada",
  "Entregada", "Pago rechazado", "Cancelada",
  "Reembolso en proceso", "Reembolso completado",
];

const ROWS_PER_PAGE = 12;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<OrderStatus, { bg: string; text: string; dot: string }> = {
  "Pendiente de pago":   { bg: "#fef9c3", text: "#713f12", dot: "#eab308" },
  "Confirmada":          { bg: "#dcfce7", text: "#14532d", dot: "#16a34a" },
  "En preparación":      { bg: "#ffedd5", text: "#7c2d12", dot: "#ea580c" },
  "Enviada":             { bg: "#dbeafe", text: "#1e3a8a", dot: "#2563eb" },
  "Entregada":           { bg: "#dcfce7", text: "#14532d", dot: "#16a34a" },
  "Pago rechazado":      { bg: "#fee2e2", text: "#7f1d1d", dot: "#dc2626" },
  "Cancelada":           { bg: "#fee2e2", text: "#7f1d1d", dot: "#dc2626" },
  "Reembolso en proceso":{ bg: "#f3e8ff", text: "#4a1d96", dot: "#7c3aed" },
  "Reembolso completado":{ bg: "#f1f5f9", text: "#475569", dot: "#94a3b8" },
};

function OrderStatusBadge({ estado }: { estado: OrderStatus }) {
  const s = STATUS_STYLES[estado] ?? { bg: "#f1f5f9", text: "#475569", dot: "#94a3b8" };
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap"
      style={{ background: s.bg, color: s.text }}
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: s.dot }} />
      {estado}
    </span>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export const OrdenesBackoffice = () => {
  const navigate = useNavigate();
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [filterEstado, setFilterEstado] = useState<OrderStatus | "">("");
  const [searchId, setSearchId] = useState("");
  
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load orders from backend
  useEffect(() => {
    let mounted = true;
    const fetchOrders = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await getOrders({
          page: currentPage,
          limit: ROWS_PER_PAGE,
          estado: filterEstado || undefined,
        });
        
        if (mounted) {
          setOrders(response.orders);
          setTotalPages(response.totalPages);
          setTotalOrders(response.total);
          
          // Fallback if backend doesn't support pagination properly
          if (response.totalPages === 0 && response.orders.length > 0) {
            setTotalPages(1);
          }
        }
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Error al cargar órdenes");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchOrders();
    return () => { mounted = false; };
  }, [currentPage, filterEstado]);

  const pages = buildPages(currentPage, totalPages);

  const handleVerDetalle = () => {
    if (!searchId.trim()) return;
    navigate(`/orders/${searchId.trim()}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">
        {/* ── Toolbar ──────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {/* Estado filter */}
          <div className="relative">
            <select
              value={filterEstado}
              onChange={e => { setFilterEstado(e.target.value as OrderStatus | ""); setCurrentPage(1); }}
              className="h-9 pl-3 pr-8 rounded-lg border border-stone-300 bg-white text-sm text-stone-700 font-medium shadow-sm cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            >
              <option value="">Todos los estados</option>
              {ORDER_STATES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <svg className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-500" viewBox="0 0 16 16" fill="none">
              <path d="M4.5 6.5L8 10L11.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          {/* ID search */}
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              value={searchId}
              onChange={e => setSearchId(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleVerDetalle()}
              placeholder="Buscar por ID…"
              className="h-9 pl-9 pr-3 w-44 rounded-lg border border-stone-300 bg-white text-sm text-stone-800 shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            />
          </div>
          <button
            onClick={handleVerDetalle}
            disabled={!searchId.trim()}
            className="h-9 px-4 rounded-lg bg-orange-700 text-white text-sm font-semibold hover:bg-orange-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Ver detalle
          </button>

          <span className="ml-auto text-xs text-stone-500 font-medium">
            {totalOrders.toLocaleString("es-AR")} órdenes
          </span>
        </div>

        {/* ── Table ────────────────────────────────────────────── */}
        {loading ? (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-12 text-center text-stone-500 text-sm">
            Cargando órdenes...
          </div>
        ) : error ? (
          <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-center text-red-600 text-sm font-medium">
            {error}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {["ID", "Comprador", "Fecha", "Estado", "Monto total"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map(row => (
                  <tr key={row.id} className="hover:bg-amber-50 dark:hover:bg-gray-800 transition-colors">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => navigate(`/orders/${row.id}`)}
                        className="font-mono text-xs font-semibold text-orange-700 hover:text-orange-900 hover:underline transition-colors"
                      >
                        {row.id}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-stone-600 font-mono text-xs">{row.comprador}</td>
                    <td className="px-4 py-3 text-stone-500 tabular-nums">{row.fecha}</td>
                    <td className="px-4 py-3">
                      <OrderStatusBadge estado={row.estado} />
                    </td>
                    <td className="px-4 py-3 text-stone-800 font-semibold tabular-nums">{row.monto}</td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-stone-400 text-sm">
                      No se encontraron órdenes
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────── */}
        {!loading && !error && (
          <div className="flex items-center justify-between mt-4 px-1">
            <span className="text-xs text-stone-500">Página {currentPage} de {totalPages || 1}</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              {pages.map((page, idx) => (
                <button
                  key={idx}
                  onClick={() => typeof page === "number" && setCurrentPage(page)}
                  disabled={page === "..."}
                  className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm transition-colors ${
                    currentPage === page
                      ? "bg-orange-700 text-white font-semibold"
                      : page === "..."
                        ? "text-stone-400 cursor-default"
                        : "text-stone-600 hover:bg-stone-100 border border-stone-200"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
