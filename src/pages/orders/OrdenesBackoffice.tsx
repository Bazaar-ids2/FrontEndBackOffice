import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { getOrders, Order, OrderStatus } from "@/services/ordersService";

// ─── Constants ───────────────────────────────────────────────────────────────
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

// ─── Skeleton loader ──────────────────────────────────────────────────────────
function TableSkeleton({ cols, rows = 8 }: { cols: number; rows?: number }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/60">
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="px-4 py-3.5">
                <div className="skeleton h-2.5 rounded-full" style={{ width: `${48 + i * 14}px` }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
          {Array.from({ length: rows }).map((_, row) => (
            <tr key={row}>
              {Array.from({ length: cols }).map((_, col) => (
                <td key={col} className="px-4 py-4">
                  <div className="skeleton h-3 rounded-full" style={{ width: `${48 + (col * 19 + row * 13) % 44}%` }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyTableState({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-14 h-14 bg-stone-100 dark:bg-stone-800 rounded-2xl flex items-center justify-center">
            <svg className="w-7 h-7 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-stone-500 dark:text-stone-400">No se encontraron órdenes</p>
          <p className="text-xs text-stone-400 dark:text-stone-500">Intentá con otro estado o período</p>
        </div>
      </td>
    </tr>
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

        {/* ── Page title ───────────────────────────────────────── */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">Órdenes</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5 font-medium">Seguimiento y gestión de pedidos</p>
          </div>
          {!loading && (
            <span className="px-3 py-1.5 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-bold text-stone-600 dark:text-stone-300 tabular-nums">
              {totalOrders.toLocaleString("es-AR")} órdenes en total
            </span>
          )}
        </div>

        {/* ── Toolbar ──────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {/* Estado filter */}
          <div className="relative">
            <select
              value={filterEstado}
              onChange={e => { setFilterEstado(e.target.value as OrderStatus | ""); setCurrentPage(1); }}
              className="h-9 pl-3 pr-8 rounded-lg border border-stone-200 bg-white dark:bg-gray-900 dark:border-stone-700 text-sm text-stone-700 dark:text-stone-300 font-medium shadow-sm cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-shadow"
            >
              <option value="">Todos los estados</option>
              {ORDER_STATES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
            <svg className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" viewBox="0 0 16 16" fill="none">
              <path d="M4.5 6.5L8 10L11.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          {/* ID search */}
          <div className="flex items-center gap-2">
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
                className="h-9 pl-9 pr-3 w-44 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 text-sm text-stone-800 dark:text-stone-200 shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-shadow"
              />
            </div>
            <button
              onClick={handleVerDetalle}
              disabled={!searchId.trim()}
              className="h-9 px-4 rounded-lg bg-orange-700 text-white text-sm font-semibold hover:bg-orange-800 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              Ver detalle
            </button>
          </div>
        </div>

        {/* ── Table ────────────────────────────────────────────── */}
        {loading ? (
          <TableSkeleton cols={5} rows={ROWS_PER_PAGE} />
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-800 p-6 text-center text-red-600 dark:text-red-400 text-sm font-medium">
            {error}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/60">
                  {["ID", "Comprador", "Fecha", "Estado", "Monto total"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {orders.length === 0
                  ? <EmptyTableState colSpan={5} />
                  : orders.map((row, i) => (
                  <tr
                    key={row.id}
                    className="table-row-enter group hover:bg-amber-50/60 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                    style={{ animationDelay: `${i * 28}ms` }}
                    onClick={() => navigate(`/orders/${row.id}`)}
                  >
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-bold text-orange-700 dark:text-orange-500 group-hover:underline">
                        #{row.id}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600 dark:text-stone-400 font-mono text-xs">{row.comprador}</td>
                    <td className="px-4 py-3.5 text-stone-500 dark:text-stone-400 tabular-nums text-xs">{row.fecha}</td>
                    <td className="px-4 py-3.5">
                      <OrderStatusBadge estado={row.estado} />
                    </td>
                    <td className="px-4 py-3.5 text-stone-800 dark:text-stone-200 font-bold tabular-nums">{row.monto}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────── */}
        {!loading && !error && (
          <div className="flex items-center justify-between mt-4 px-1">
            <span className="text-xs text-stone-400 dark:text-stone-500 font-medium">
              Página <span className="text-stone-600 dark:text-stone-300 font-bold">{currentPage}</span> de {totalPages || 1}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              {pages.map((page, idx) => (
                <button
                  key={idx}
                  onClick={() => typeof page === "number" && setCurrentPage(page)}
                  disabled={page === "..."}
                  className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-all ${
                    currentPage === page
                      ? "bg-orange-700 text-white font-bold shadow-sm scale-105"
                      : page === "..."
                        ? "text-stone-400 cursor-default"
                        : "text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 border border-stone-200 dark:border-stone-700"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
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
