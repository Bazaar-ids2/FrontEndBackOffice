import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import {
  getProductById,
  disableProduct,
  enableProduct,
} from "@/services/productsService";
import type { ProductDetail } from "@/services/productsService";

const ArrowLeft = ({ className }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    fill="none"
  >
    <path
      d="M10 12L6 8L10 4"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const DetalleProducto = (): JSX.Element => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    setLoading(true);
    setError("");

    getProductById(id)
      .then((data) => {
        if (!cancelled) {
          setProduct(data);
          setSelectedThumb(0);
        }
      })
      .catch(() => {
        if (!cancelled) setError("Error al cargar el producto");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleToggle = async () => {
    if (!product) return;
    setActionLoading(true);
    try {
      if (product.estado === "Deshabilitado") {
        await enableProduct(product.id);
        setProduct({ ...product, estado: "Activo" });
      } else {
        await disableProduct(product.id);
        setProduct({ ...product, estado: "Deshabilitado" });
      }
    } catch {
      setError("Error al actualizar el producto");
    } finally {
      setActionLoading(false);
    }
  };

  const isEnabled = product ? product.estado !== "Deshabilitado" : false;
  const mainImage = product?.imagenes?.[selectedThumb] ?? null;

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="relative flex-1 w-full min-h-[639px] bg-amber-100">
        {/* Loading / Error */}
        {loading && (
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <span className="text-stone-500 text-sm">Cargando producto...</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex items-center justify-center h-full min-h-[400px]">
            <span className="text-red-600 text-sm">{error}</span>
          </div>
        )}

        {product && !loading && (
          <>
            {/* Back button */}
            <div className="absolute top-3 left-7 flex items-center gap-1 cursor-pointer" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-8 h-8 text-[#1e1e1e]" />
              <span className="font-normal text-[#1e1e1e] text-xl tracking-[-0.40px] leading-[24px]">
                Volver
              </span>
            </div>

            {/* Thumbnail strip */}
            <div className="absolute top-[58px] left-[35px] flex flex-col gap-2">
              {product.imagenes.map((src, idx) => (
                <div
                  key={idx}
                  onClick={() => setSelectedThumb(idx)}
                  className={`w-[72px] h-[72px] rounded-md border border-solid cursor-pointer flex items-center justify-center overflow-hidden ${
                    selectedThumb === idx
                      ? "border-orange-700"
                      : "border-[#cac4d0]"
                  }`}
                >
                  <img
                    src={src}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>

            {/* Main product image */}
            <div className="absolute top-[58px] left-[119px] w-[513px] h-[222px] flex items-center justify-center bg-white rounded overflow-hidden">
              {mainImage ? (
                <img
                  src={mainImage}
                  alt={product.nombre}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full bg-stone-100 flex items-center justify-center">
                  <span className="text-stone-400 text-sm">Sin imagen</span>
                </div>
              )}
            </div>

            {/* Product name */}
            <div className="absolute top-[58px] left-[659px] w-[421px]">
              <p className="font-semibold text-[#1e1e1e] text-xl tracking-[-0.40px] leading-[24px]">
                {product.nombre}
              </p>
            </div>

            {/* Price */}
            <div className="absolute top-[136px] left-[659px]">
              <div className="font-medium text-[#1e1e1e] text-4xl tracking-[-0.72px] leading-[43.2px] whitespace-nowrap">
                {product.precio}
              </div>
            </div>

            {/* Stock */}
            <div className="absolute top-[184px] left-[659px]">
              <div className="font-normal text-[#1e1e1e] text-xl tracking-[-0.40px] leading-[24px] whitespace-nowrap">
                Stock disponible: {product.stock}
              </div>
            </div>

            {/* Info section (vendor, description, category) */}
            <div className="absolute top-[300px] left-[119px] w-[652px] h-[317px]">
              {/* Dividers */}
              <div className="absolute top-[77px] left-0 w-[89%] h-px bg-[#d9d9d9]" />
              <div className="absolute top-[252px] left-0 w-[89%] h-px bg-[#d9d9d9]" />

              {/* Vendedor label */}
              <div className="absolute top-0 left-0 font-semibold text-stone-900 text-xl leading-[normal] whitespace-nowrap">
                Vendedor
              </div>

              {/* Vendor avatar */}
              {product.vendedorAvatar && (
                <img
                  className="absolute top-7 left-0 w-[31px] h-[31px] rounded-full object-cover"
                  alt={product.vendedorNombre}
                  src={product.vendedorAvatar}
                />
              )}

              {/* Vendor name */}
              <div className="absolute top-8 left-[41px] font-medium text-[#1e1e1e] text-xl tracking-[-0.40px] leading-[24px] whitespace-nowrap">
                {product.vendedorNombre}
              </div>

              {/* Description label */}
              <div className="absolute top-[90px] left-0 font-semibold text-stone-900 text-xl leading-[normal] whitespace-nowrap">
                Descripción
              </div>

              {/* Description text */}
              <p className="absolute top-[120px] left-0 w-[580px] font-normal text-black text-base tracking-[-0.32px] leading-[19.2px]">
                {product.descripcion}
              </p>

              {/* Category label */}
              <div className="absolute top-[259px] left-0 font-semibold text-stone-900 text-xl leading-[normal] whitespace-nowrap">
                Categoría
              </div>

              {/* Category value */}
              <div className="absolute top-[293px] left-0 font-medium text-[#1e1e1e] text-xl tracking-[-0.40px] leading-[24px] whitespace-nowrap">
                {product.categoria}
              </div>
            </div>

            {/* Status history section */}
            <div className="absolute top-[300px] left-[65%] w-[28%]">
              <div className="font-semibold text-stone-900 text-xl leading-[normal] whitespace-nowrap mb-4">
                Historial de estados
              </div>

              <div className="flex flex-col gap-2 mb-6">
                {product.historialEstados.map((entry, idx) => (
                  <div key={idx} className="flex flex-col gap-0.5">
                    <div
                      className={`text-[13px] leading-[normal] ${
                        entry.orange
                          ? "font-bold text-orange-700"
                          : "font-medium text-stone-900"
                      }`}
                    >
                      {entry.label}
                    </div>
                    <div className="font-normal text-stone-500 text-[11px] leading-[normal]">
                      {entry.fecha}
                    </div>
                  </div>
                ))}
              </div>

              {/* Enable / Disable button */}
              <button
                onClick={handleToggle}
                disabled={actionLoading}
                className="all-[unset] box-border w-full h-12 flex items-center justify-center bg-orange-700 rounded-md cursor-pointer hover:bg-orange-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <span className="font-bold text-white text-[15px] leading-[normal] whitespace-nowrap">
                  {actionLoading
                    ? "..."
                    : isEnabled
                      ? "Deshabilitar"
                      : "Habilitar"}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
