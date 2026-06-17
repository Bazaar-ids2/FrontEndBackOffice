import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import {
  getProductById,
  disableProduct,
  enableProduct,
} from "@/services/productsService";
import type { ProductDetail } from "@/services/productsService";

const ArrowLeft = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none">
    <path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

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
      style={{
        transform: "translateX(-50%)",
        background: ok ? "#166534" : "#991b1b",
        color: "#fff",
        animation: "slideUpToast 0.3s cubic-bezier(0.34, 1.4, 0.64, 1) both",
      }}
    >
      <span className="flex-shrink-0">
        {ok ? (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
        )}
      </span>
      <span className="text-sm font-medium leading-snug flex-1">{toast.message}</span>
      <button onClick={onDismiss} className="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity ml-1">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────
function ProductSkeleton() {
  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />
      <div className="flex-1 w-full">
        <div className="w-full max-w-[1500px] mx-auto px-6 md:px-10 xl:px-14 pt-5 md:pt-8 pb-10">
          <div className="skeleton h-6 w-24 rounded-lg mb-8" />
          <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1.25fr] gap-8 xl:gap-10">
            <div className="flex flex-col gap-8">
              <div className="grid grid-cols-[76px_1fr] md:grid-cols-[92px_1fr] gap-4 min-h-[280px] md:min-h-[360px]">
                <div className="flex flex-col gap-3">
                  {[0, 1, 2].map(i => <div key={i} className="skeleton w-[76px] h-[76px] md:w-[92px] md:h-[92px] rounded-lg" />)}
                </div>
                <div className="skeleton rounded-xl w-full min-h-[280px] md:min-h-[360px]" />
              </div>
              <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-8 flex flex-col gap-6">
                <div className="pb-6 border-b border-stone-100 dark:border-stone-800 flex flex-col gap-4">
                  <div className="skeleton h-8 w-28 rounded-lg" />
                  <div className="flex items-center gap-4">
                    <div className="skeleton w-12 h-12 rounded-full" />
                    <div className="skeleton h-6 w-40 rounded-lg" />
                  </div>
                </div>
                <div className="py-6 border-b border-stone-100 dark:border-stone-800 flex flex-col gap-3">
                  <div className="skeleton h-8 w-36 rounded-lg" />
                  <div className="skeleton h-4 w-full rounded-lg" />
                  <div className="skeleton h-4 w-4/5 rounded-lg" />
                  <div className="skeleton h-4 w-3/5 rounded-lg" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="skeleton h-8 w-28 rounded-lg" />
                  <div className="skeleton h-6 w-32 rounded-lg" />
                </div>
              </div>
            </div>
            <div className="flex flex-col gap-6">
              <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-8 flex flex-col gap-5">
                <div className="skeleton h-7 w-3/4 rounded-lg" />
                <div className="skeleton h-14 w-1/2 rounded-lg" />
                <div className="skeleton h-6 w-40 rounded-lg" />
              </div>
              <div className="rounded-2xl border border-stone-200 dark:border-stone-700 p-8 flex flex-col gap-5">
                <div className="skeleton h-8 w-44 rounded-lg" />
                {[0, 1, 2].map(i => (
                  <div key={i} className="flex flex-col gap-1.5">
                    <div className="skeleton h-5 rounded-lg" style={{ width: `${55 + i * 15}%` }} />
                    <div className="skeleton h-4 w-24 rounded-lg" />
                  </div>
                ))}
                <div className="skeleton h-14 w-full rounded-xl mt-2" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Error state ──────────────────────────────────────────────────────────────
function ProductError({ message, onBack }: { message: string; onBack: () => void }) {
  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-16">
        <div className="w-16 h-16 bg-red-100 dark:bg-red-950/40 rounded-2xl flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
        </div>
        <h2 className="text-lg font-black text-stone-900 dark:text-stone-100 mb-1 tracking-tight">No se pudo cargar el producto</h2>
        <p className="text-sm text-stone-500 dark:text-stone-400 mb-6 text-center max-w-sm">{message}</p>
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl text-sm font-bold hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver
        </button>
      </div>
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export const DetalleProducto = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isToggling, setIsToggling] = useState(false);
  const [toast, setToast] = useState<ToastMsg | null>(null);

  const showToast = useCallback((message: string, type: ToastType) => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadProduct() {
      if (!id) { setLoadError("Producto no encontrado"); setLoading(false); return; }
      try {
        setLoading(true);
        setLoadError("");
        const data = await getProductById(id);
        if (!cancelled) { setProduct(data); setSelectedThumb(0); }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Error al cargar el producto");
          setProduct(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadProduct();
    return () => { cancelled = true; };
  }, [id]);

  const handleToggle = async () => {
    if (!product) return;
    setIsToggling(true);
    try {
      const nextEstado = product.estado === "Deshabilitado"
        ? await enableProduct(product.id)
        : await disableProduct(product.id);
      setProduct({ ...product, estado: nextEstado });
      setShowConfirmModal(false);
      showToast(
        nextEstado === "Deshabilitado"
          ? "Producto deshabilitado correctamente."
          : "Producto habilitado correctamente.",
        "success"
      );
    } catch (err) {
      setShowConfirmModal(false);
      showToast(
        err instanceof Error ? err.message : "No se pudo cambiar el estado del producto",
        "error"
      );
    } finally {
      setIsToggling(false);
    }
  };

  if (loading) return <ProductSkeleton />;
  if (loadError || !product) return <ProductError message={loadError || "Producto no encontrado"} onBack={() => navigate(-1)} />;

  const isEnabled = product.estado !== "Deshabilitado";
  const mainImage = product.imagenes?.[selectedThumb] ?? null;

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 w-full">
        <div className="w-full max-w-[1500px] mx-auto px-6 md:px-10 xl:px-14 pt-5 md:pt-8 pb-10 md:pb-14">

          {/* Back button */}
          <button
            type="button"
            className="inline-flex items-center gap-2.5 cursor-pointer mb-6 md:mb-10 text-stone-800 dark:text-stone-200 hover:text-orange-700 dark:hover:text-orange-400 transition-colors"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="w-6 h-6" />
            <span className="font-semibold text-xl leading-7">Volver</span>
          </button>

          <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1.25fr] gap-8 xl:gap-10">
            {/* ── Left column ── */}
            <div className="flex flex-col gap-8">
              <div className="grid grid-cols-[76px_1fr] md:grid-cols-[92px_1fr] gap-4 md:gap-6 min-h-[280px] md:min-h-[360px]">
                {/* Thumbnail strip */}
                <div className="flex flex-col gap-3 md:gap-4">
                  {product.imagenes.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setSelectedThumb(idx)}
                      className={`w-[76px] h-[76px] md:w-[92px] md:h-[92px] rounded-lg border-2 cursor-pointer flex items-center justify-center overflow-hidden transition-all ${
                        selectedThumb === idx
                          ? "border-orange-700 shadow-md"
                          : "border-stone-200 dark:border-stone-700 hover:border-stone-400"
                      }`}
                    >
                      <img src={src} alt={`Imagen ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>

                {/* Main image */}
                <div className="w-full h-full min-h-[280px] md:min-h-[360px] flex items-center justify-center bg-stone-50 dark:bg-stone-900 rounded-xl overflow-hidden border border-stone-200 dark:border-stone-700">
                  {mainImage ? (
                    <img src={mainImage} alt={product.nombre} className="w-full h-full object-contain" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-stone-400">
                      <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                      </svg>
                      <span className="text-sm font-medium">Sin imagen</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Info: vendor, description, category */}
              <section className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 p-6 md:p-8 lg:p-10">
                <div className="pb-6 border-b border-stone-100 dark:border-stone-800">
                  <h2 className="font-bold text-stone-900 dark:text-stone-100 text-2xl md:text-3xl leading-tight mb-4">Vendedor</h2>
                  <div className="flex items-center gap-4">
                    {product.vendedorAvatar && (
                      <img className="w-11 h-11 md:w-14 md:h-14 rounded-full object-cover" alt={product.vendedorNombre} src={product.vendedorAvatar} />
                    )}
                    <div className="font-semibold text-stone-800 dark:text-stone-200 text-xl md:text-2xl">{product.vendedorNombre}</div>
                  </div>
                </div>

                <div className="py-6 border-b border-stone-100 dark:border-stone-800">
                  <h3 className="font-bold text-stone-900 dark:text-stone-100 text-2xl md:text-3xl leading-tight mb-3">Descripción</h3>
                  <p className="text-stone-600 dark:text-stone-400 text-base md:text-lg leading-relaxed max-w-[860px]">{product.descripcion}</p>
                </div>

                <div className="pt-6">
                  <h3 className="font-bold text-stone-900 dark:text-stone-100 text-2xl md:text-3xl leading-tight mb-2">Categoría</h3>
                  <span className="inline-flex items-center px-3 py-1 rounded-full bg-orange-100 dark:bg-orange-950/40 text-orange-800 dark:text-orange-300 text-sm font-bold">
                    {product.categoria}
                  </span>
                </div>
              </section>
            </div>

            {/* ── Right column ── */}
            <aside className="flex flex-col gap-6 md:gap-8">
              {/* Price / stock card */}
              <section className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 p-7 md:p-10 lg:p-12">
                <p className="font-bold text-stone-900 dark:text-stone-100 text-2xl md:text-3xl leading-tight mb-5 max-w-[24ch]">
                  {product.nombre}
                </p>
                <div className="font-black text-stone-900 dark:text-stone-100 text-4xl md:text-5xl tracking-tight leading-none mb-5">
                  {product.precio}
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-4 h-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5m8.25 3v6.75m0 0l-3-3m3 3l3-3M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z" />
                  </svg>
                  <span className="text-stone-500 dark:text-stone-400 text-base font-medium">
                    Stock: <span className="font-bold text-stone-800 dark:text-stone-200">{product.stock}</span>
                  </span>
                </div>
              </section>

              {/* State history + action */}
              <section className="rounded-2xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 p-6 md:p-8 lg:p-10">
                <div className="font-bold text-stone-900 dark:text-stone-100 text-2xl md:text-3xl leading-tight mb-5">Historial de estados</div>

                {product.historialEstados.length > 0 ? (
                  <div className="flex flex-col gap-4 mb-7">
                    {product.historialEstados.map((entry, idx) => (
                      <div key={idx} className="flex flex-col gap-0.5">
                        <div className={`text-base md:text-lg leading-tight font-semibold ${
                          entry.orange ? "text-orange-700 dark:text-orange-400" : "text-stone-800 dark:text-stone-200"
                        }`}>
                          {entry.label}
                        </div>
                        <div className="text-stone-400 dark:text-stone-500 text-sm leading-tight">{entry.fecha}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-stone-400 dark:text-stone-500 italic mb-7">Sin historial registrado.</p>
                )}

                <button
                  disabled={isToggling}
                  onClick={() => setShowConfirmModal(true)}
                  className={`w-full h-14 flex items-center justify-center rounded-xl font-bold text-white text-lg transition-all active:scale-[0.98] disabled:opacity-60 ${
                    isEnabled
                      ? "bg-red-600 hover:bg-red-700"
                      : "bg-green-600 hover:bg-green-700"
                  }`}
                >
                  {isEnabled ? "Deshabilitar producto" : "Habilitar producto"}
                </button>
              </section>
            </aside>
          </div>
        </div>
      </div>

      {/* ── Confirm modal ────────────────────────────────────────── */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 overlay-enter flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}
        >
          <div className="modal-enter bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-stone-200 dark:border-stone-700">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${
              isEnabled ? "bg-red-100 dark:bg-red-950/40" : "bg-green-100 dark:bg-green-950/40"
            }`}>
              {isEnabled ? (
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
              {isEnabled ? "¿Deshabilitar producto?" : "¿Habilitar producto?"}
            </h2>
            <p className="text-stone-500 dark:text-stone-400 text-sm mb-5 leading-relaxed">
              {isEnabled
                ? `"${product.nombre}" dejará de aparecer en la app.`
                : `"${product.nombre}" volverá a estar visible en la app.`}
            </p>
            <div className="flex gap-2">
              <button
                disabled={isToggling}
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 h-10 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-sm font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                disabled={isToggling}
                onClick={() => void handleToggle()}
                className={`flex-1 h-10 rounded-xl text-white text-sm font-bold transition-all active:scale-95 disabled:opacity-50 ${
                  isEnabled ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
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

      {/* ── Toast ────────────────────────────────────────────────── */}
      {toast && <Toast key={toast.id} toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  );
};
