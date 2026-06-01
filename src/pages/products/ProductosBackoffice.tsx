import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { getProducts, disableProduct, enableProduct } from "@/services/productsService";
import type { Product } from "@/services/productsService";
import { DevTag } from "@/components/DevTag";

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

const ROWS_PER_PAGE = 12;

export const ProductosBackoffice = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isToggling, setIsToggling] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const res = await getProducts();
        if (!cancelled) { setProducts(res.products); setCurrentPage(1); }
      } catch (err) {
        if (!cancelled) {
          setProducts([]);
          setError(err instanceof Error ? err.message : "No se pudieron cargar los productos");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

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
    setError("");
    try {
      const nextEstado = getAction(pendingProduct.estado) === "Deshabilitar"
        ? await disableProduct(pendingProduct.id)
        : await enableProduct(pendingProduct.id);
      setProducts(prev => prev.map(p => p.id === pendingProduct.id ? { ...p, estado: nextEstado } : p));
      setPendingProduct(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado");
    } finally {
      setIsToggling(false);
    }
  };

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">
        <DevTag label="Maquetado" className="mb-4" />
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
              className="h-9 w-full pl-9 pr-3 rounded-lg border border-stone-300 bg-white text-sm text-stone-800 shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            />
          </div>
          <span className="ml-auto text-xs text-stone-500 font-medium">
            {filtered.length.toLocaleString("es-AR")} productos
          </span>
        </div>

        {/* ── Error / Loading ───────────────────────────────────── */}
        {loading && (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-12 text-center text-stone-500 text-sm">
            Cargando productos...
          </div>
        )}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">{error}</div>
        )}

        {/* ── Table ────────────────────────────────────────────── */}
        {!loading && !error && (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {["Nombre", "Vendedor", "Precio", "Estado", "Acción"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paginated.map(row => (
                  <tr key={row.id} className="hover:bg-amber-50 dark:hover:bg-gray-800 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        to={`/products/${row.id}`}
                        className="font-medium text-orange-700 hover:text-orange-900 hover:underline transition-colors"
                      >
                        {row.nombre}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-stone-600">{row.vendedor}</td>
                    <td className="px-4 py-3 text-stone-800 font-semibold tabular-nums">{row.precio}</td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={row.estado} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setPendingProduct(row)}
                        disabled={isToggling}
                        className={`text-xs font-semibold px-3 py-1 rounded-lg border transition-colors disabled:opacity-50 ${
                          getAction(row.estado) === "Deshabilitar"
                            ? "border-red-200 text-red-700 hover:bg-red-50"
                            : "border-green-200 text-green-700 hover:bg-green-50"
                        }`}
                      >
                        {getAction(row.estado)}
                      </button>
                    </td>
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-stone-400 text-sm">
                      No se encontraron productos
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────── */}
        {!loading && (
          <div className="flex items-center justify-between mt-4 px-1">
            <span className="text-xs text-stone-500">Página {currentPage} de {totalPages}</span>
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
                disabled={currentPage === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Confirm modal ────────────────────────────────────────── */}
      {pendingProduct && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-stone-900 text-lg font-bold mb-1">
              {getAction(pendingProduct.estado) === "Deshabilitar" ? "¿Deshabilitar producto?" : "¿Habilitar producto?"}
            </h2>
            <p className="text-stone-500 text-sm mb-5">
              {getAction(pendingProduct.estado) === "Deshabilitar"
                ? `"${pendingProduct.nombre}" dejará de aparecer en la app.`
                : `"${pendingProduct.nombre}" volverá a estar visible en la app.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPendingProduct(null)}
                disabled={isToggling}
                className="flex-1 h-10 rounded-xl border border-stone-300 text-stone-700 text-sm font-medium hover:bg-stone-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => void confirmToggle()}
                disabled={isToggling}
                className={`flex-1 h-10 rounded-xl text-white text-sm font-semibold transition-colors ${
                  getAction(pendingProduct.estado) === "Deshabilitar"
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {isToggling ? "Confirmando…" : "Sí, confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
