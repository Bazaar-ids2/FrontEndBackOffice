import { useState, useEffect, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { getProducts, disableProduct, enableProduct } from "@/services/productsService";
import type { Product } from "@/services/productsService";

// ─── Toast ────────────────────────────────────────────────────────────────────
type ToastType = "success" | "error";
interface ToastMsg { id: number; message: string; type: ToastType; }

function Toast({ toast, onDismiss }: { toast: ToastMsg; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000);
    return () => clearTimeout(t);
  }, [onDismiss]);
  const ok = toast.type === "success";
  return (
    <div
      className="fixed bottom-6 left-1/2 z-[100] px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] max-w-[420px]"
      style={{ transform: "translateX(-50%)", background: ok ? "#166534" : "#991b1b", color: "#fff", animation: "slideUpToast 0.3s cubic-bezier(0.34, 1.4, 0.64, 1) both" }}
    >
      <span className="flex-shrink-0">
        {ok ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /></svg>
        )}
      </span>
      <span className="text-sm font-medium leading-snug flex-1">{toast.message}</span>
      <button onClick={onDismiss} className="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity ml-1">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
      </button>
    </div>
  );
}

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

function getAction(estado: Product["estado"]): "Deshabilitar" | "Habilitar" {
  return estado === "Deshabilitado" ? "Habilitar" : "Deshabilitar";
}

function EstadoBadge({ estado }: { estado: Product["estado"] }) {
  const active = estado !== "Deshabilitado";
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={active ? { background: "#dcfce7", color: "#166534" } : { background: "#fee2e2", color: "#991b1b" }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: active ? "#16a34a" : "#dc2626" }} />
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-stone-500 dark:text-stone-400">No se encontraron productos</p>
          <p className="text-xs text-stone-400 dark:text-stone-500">Intentá con otro término de búsqueda</p>
        </div>
      </td>
    </tr>
  );
}

const ROWS_PER_PAGE = 12;

export const ProductosBackoffice = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isToggling, setIsToggling] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [toast, setToast] = useState<ToastMsg | null>(null);
  const showToast = useCallback((message: string, type: ToastType) => setToast({ id: Date.now(), message, type }), []);

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setLoadError("");
        const res = await getProducts();
        if (!cancelled) { setProducts(res.products); setCurrentPage(1); }
      } catch (err) {
        if (!cancelled) {
          setProducts([]);
          setLoadError(err instanceof Error ? err.message : "No se pudieron cargar los productos");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [retryCount]);

  const filtered = useMemo(() => {
    const t = searchTerm.trim().toLowerCase();
    if (!t) return products;
    return products.filter(p => p.nombre.toLowerCase().includes(t) || p.vendedor.toLowerCase().includes(t));
  }, [products, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE),
    [filtered, currentPage],
  );

  const confirmToggle = async () => {
    if (!pendingProduct) return;
    setIsToggling(true);
    const action = getAction(pendingProduct.estado);
    try {
      const nextEstado = action === "Deshabilitar"
        ? await disableProduct(pendingProduct.id)
        : await enableProduct(pendingProduct.id);
      setProducts(prev => prev.map(p => p.id === pendingProduct.id ? { ...p, estado: nextEstado } : p));
      setPendingProduct(null);
      showToast(
        action === "Deshabilitar"
          ? `"${pendingProduct.nombre}" fue deshabilitado.`
          : `"${pendingProduct.nombre}" fue habilitado.`,
        "success"
      );
    } catch (err) {
      setPendingProduct(null);
      showToast(err instanceof Error ? err.message : "No se pudo cambiar el estado", "error");
    } finally {
      setIsToggling(false);
    }
  };

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">

        {/* ── Page title ───────────────────────────────────────── */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">Productos</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5 font-medium">Catálogo y gestión de publicaciones</p>
          </div>
          {!loading && (
            <span className="px-3 py-1.5 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-bold text-stone-600 dark:text-stone-300 tabular-nums">
              {filtered.length.toLocaleString("es-AR")} productos
            </span>
          )}
        </div>

        {/* ── Toolbar ──────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={e => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              placeholder="Buscar producto o vendedor…"
              className="h-9 w-full pl-9 pr-3 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 text-sm text-stone-800 dark:text-stone-200 shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-shadow"
            />
          </div>
        </div>

        {/* ── Error ────────────────────────────────────────────── */}
        {loadError && !loading && (
          <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-4 text-red-700 dark:text-red-400 text-sm mb-4 flex items-center justify-between gap-4">
            <span>{loadError}</span>
            <button
              onClick={() => setRetryCount(c => c + 1)}
              className="flex-shrink-0 text-xs font-bold px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-700 hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* ── Table ────────────────────────────────────────────── */}
        {loading ? (
          <TableSkeleton cols={5} rows={ROWS_PER_PAGE} />
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/60">
                  {["Nombre", "Vendedor", "Precio", "Estado", "Acción"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {paginated.length === 0
                  ? <EmptyTableState colSpan={5} />
                  : paginated.map((row, i) => (
                  <tr
                    key={row.id}
                    className="table-row-enter group hover:bg-amber-50/60 dark:hover:bg-gray-800 transition-colors"
                    style={{ animationDelay: `${i * 28}ms` }}
                  >
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/products/${row.id}`}
                        className="font-semibold text-orange-700 dark:text-orange-500 hover:text-orange-900 dark:hover:text-orange-400 hover:underline transition-colors"
                      >
                        {row.nombre}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-stone-600 dark:text-stone-400">{row.vendedor}</td>
                    <td className="px-4 py-3.5 text-stone-800 dark:text-stone-200 font-bold tabular-nums">{row.precio}</td>
                    <td className="px-4 py-3.5">
                      <EstadoBadge estado={row.estado} />
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        onClick={() => setPendingProduct(row)}
                        disabled={isToggling}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all active:scale-95 disabled:opacity-50 ${
                          getAction(row.estado) === "Deshabilitar"
                            ? "border-red-200 dark:border-red-800 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                            : "border-green-200 dark:border-green-800 text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/30"
                        }`}
                      >
                        {getAction(row.estado)}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────── */}
        {!loading && (
          <div className="flex items-center justify-between mt-4 px-1">
            <span className="text-xs text-stone-400 dark:text-stone-500 font-medium">
              Página <span className="text-stone-600 dark:text-stone-300 font-bold">{currentPage}</span> de {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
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
                disabled={currentPage === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Toast ────────────────────────────────────────────────── */}
      {toast && <Toast key={toast.id} toast={toast} onDismiss={() => setToast(null)} />}

      {/* ── Confirm modal ────────────────────────────────────────── */}
      {pendingProduct && (
        <div className="fixed inset-0 z-50 overlay-enter flex items-center justify-center px-4" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}>
          <div className="modal-enter bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-stone-200 dark:border-stone-700">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
              getAction(pendingProduct.estado) === "Deshabilitar" ? "bg-red-100 dark:bg-red-950/40" : "bg-green-100 dark:bg-green-950/40"
            }`}>
              {getAction(pendingProduct.estado) === "Deshabilitar" ? (
                <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              )}
            </div>
            <h2 className="text-stone-900 dark:text-stone-100 text-lg font-black mb-1 tracking-tight">
              {getAction(pendingProduct.estado) === "Deshabilitar" ? "¿Deshabilitar producto?" : "¿Habilitar producto?"}
            </h2>
            <p className="text-stone-500 dark:text-stone-400 text-sm mb-5 leading-relaxed">
              {getAction(pendingProduct.estado) === "Deshabilitar"
                ? `"${pendingProduct.nombre}" dejará de aparecer en la app.`
                : `"${pendingProduct.nombre}" volverá a estar visible en la app.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPendingProduct(null)}
                disabled={isToggling}
                className="flex-1 h-10 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-sm font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={() => void confirmToggle()}
                disabled={isToggling}
                className={`flex-1 h-10 rounded-xl text-white text-sm font-bold transition-all active:scale-95 ${
                  getAction(pendingProduct.estado) === "Deshabilitar"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {isToggling ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                    </svg>
                    Confirmando…
                  </span>
                ) : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
