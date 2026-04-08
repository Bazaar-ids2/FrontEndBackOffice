import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";

// APIs deshabilitadas temporalmente porque no existen en este entorno.
// import {
//   getProductById,
//   disableProduct,
//   enableProduct,
// } from "@/services/productsService";

type ProductStatus = "Activo" | "Sin stock" | "Deshabilitado";

type StatusHistoryEntry = {
  label: string;
  fecha: string;
  bold?: boolean;
  orange?: boolean;
};

type ProductDetail = {
  id: string;
  nombre: string;
  vendedor: string;
  precio: string;
  estado: ProductStatus;
  stock: number;
  vendedorNombre: string;
  vendedorAvatar?: string;
  descripcion: string;
  categoria: string;
  imagenes: string[];
  historialEstados: StatusHistoryEntry[];
};

export const MOCK_PRODUCT_ID = "mock-product";

const MOCK_PRODUCT_DETAIL: ProductDetail = {
  id: MOCK_PRODUCT_ID,
  nombre: "Zapatillas Nike Sb Malor Te Para Hombre Marrón 201",
  vendedor: "Nike",
  precio: "$ 169.999",
  estado: "Deshabilitado",
  stock: 201,
  vendedorNombre: "Nike",
  vendedorAvatar: "https://placehold.co/62x62/f6f3df/1e1e1e?text=N",
  descripcion:
    "¡Rompe estas zapatillas! Diseñado para patinadores principiantes, los SB Malor están hechos para soportar largas horas de práctica mientras perfeccionas tus habilidades. Las capas de gamuza y lona ayudan a hacer que sean duraderos y la suela combina un patrón de espiguilla con el patrón circular de los Air Force 1 para ayudar a resaltar tanto el agarre como el movimiento.",
  categoria: "Moda",
  imagenes: [
    "https://placehold.co/1024x540/f0eee2/1f2937?text=Imagen+principal",
    "https://placehold.co/220x220/e5e7eb/111827?text=Thumbnail+1",
    "https://placehold.co/220x220/dbeafe/1e3a8a?text=Thumbnail+2",
  ],
  historialEstados: [
    { label: "Activo", fecha: "12/03 08:51" },
    { label: "Sin Stock", fecha: "12/03 09:00" },
    { label: "Activo", fecha: "12/03 14:30" },
    {
      label: "Deshabilitado por vendedor",
      fecha: "13/03 10:00",
      orange: true,
    },
  ],
};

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

export const DetalleProducto = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError("");

    /*
    Código de API comentado por backend inexistente:
    if (!id) return;
    getProductById(id)
      .then((data) => {
        setProduct(data);
        setSelectedThumb(0);
      })
      .catch(() => {
        setError("Error al cargar el producto");
      })
      .finally(() => {
        setLoading(false);
      });
    */

    if (!id) {
      setError("Producto no encontrado");
      setLoading(false);
      return;
    }

    setProduct({ ...MOCK_PRODUCT_DETAIL, id: MOCK_PRODUCT_ID });
    setSelectedThumb(0);
    setLoading(false);
  }, [id]);

  const handleToggle = () => {
    if (!product) return;

    /*
    Código de API comentado por backend inexistente:
    if (product.estado === "Deshabilitado") {
      await enableProduct(product.id);
      setProduct({ ...product, estado: "Activo" });
    } else {
      await disableProduct(product.id);
      setProduct({ ...product, estado: "Deshabilitado" });
    }
    */

    setProduct({
      ...product,
      estado: product.estado === "Deshabilitado" ? "Activo" : "Deshabilitado",
    });

    setShowConfirmModal(false);
  };

  const isEnabled = product ? product.estado !== "Deshabilitado" : false;
  const mainImage = product?.imagenes?.[selectedThumb] ?? null;

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="flex-1 w-full bg-amber-100">
        {/* Loading / Error */}
        {loading && (
          <div className="flex items-center justify-center min-h-[60vh]">
            <span className="text-stone-500 text-lg">Cargando producto...</span>
          </div>
        )}

        {error && !loading && (
          <div className="flex items-center justify-center min-h-[60vh] px-6">
            <span className="text-red-600 text-lg">{error}</span>
          </div>
        )}

        {product && !loading && (
          <div className="w-full max-w-[1500px] mx-auto px-6 md:px-10 xl:px-14 pt-5 md:pt-8 pb-10 md:pb-14">
            {/* Back button */}
            <button
              type="button"
              className="inline-flex items-center gap-2.5 cursor-pointer mb-6 md:mb-10"
              onClick={() => navigate(-1)}
            >
              <ArrowLeft className="w-8 h-8 text-[#1e1e1e]" />
              <span className="font-medium text-[#1e1e1e] text-2xl leading-7">
                Volver
              </span>
            </button>

            <div className="grid grid-cols-1 xl:grid-cols-[1.55fr_1.25fr] gap-8 xl:gap-10">
              <div className="flex flex-col gap-8">
                <div className="grid grid-cols-[76px_1fr] md:grid-cols-[92px_1fr] gap-4 md:gap-6 min-h-[280px] md:min-h-[360px]">
                  {/* Thumbnail strip */}
                  <div className="flex flex-col gap-3 md:gap-4">
                    {product.imagenes.map((src, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedThumb(idx)}
                        className={`w-[76px] h-[76px] md:w-[92px] md:h-[92px] rounded-lg border border-solid cursor-pointer flex items-center justify-center overflow-hidden transition-all ${
                          selectedThumb === idx
                            ? "border-orange-700 shadow-sm"
                            : "border-[#cac4d0]"
                        }`}
                      >
                        <img
                          src={src}
                          alt={`Thumbnail ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>

                  {/* Main product image */}
                  <div className="w-full h-full min-h-[280px] md:min-h-[360px] flex items-center justify-center bg-white rounded-xl overflow-hidden border border-[#ddd1b0]">
                    {mainImage ? (
                      <img
                        src={mainImage}
                        alt={product.nombre}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="w-full h-full bg-stone-100 flex items-center justify-center">
                        <span className="text-stone-400 text-base">Sin imagen</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Info section (vendor, description, category) */}
                <section className="rounded-2xl border border-[#ddd1b0] bg-[#f7efcf] p-6 md:p-8 lg:p-10">
                  <div className="pb-6 border-b border-[#d9d9d9]">
                    <h2 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight mb-4">
                      Vendedor
                    </h2>

                    <div className="flex items-center gap-4 md:gap-5">
                      {product.vendedorAvatar && (
                        <img
                          className="w-[46px] h-[46px] md:w-[56px] md:h-[56px] rounded-full object-cover"
                          alt={product.vendedorNombre}
                          src={product.vendedorAvatar}
                        />
                      )}

                      <div className="font-medium text-[#1e1e1e] text-2xl md:text-[28px] leading-tight">
                        {product.vendedorNombre}
                      </div>
                    </div>
                  </div>

                  <div className="py-6 md:py-7 border-b border-[#d9d9d9]">
                    <h3 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight mb-3 md:mb-4">
                      Descripción
                    </h3>
                    <p className="max-w-[860px] font-normal text-black text-lg md:text-[23px] leading-8 md:leading-9">
                      {product.descripcion}
                    </p>
                  </div>

                  <div className="pt-6 md:pt-7">
                    <h3 className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight mb-2">
                      Categoría
                    </h3>
                    <div className="font-medium text-[#1e1e1e] text-2xl md:text-[28px] leading-tight">
                      {product.categoria}
                    </div>
                  </div>
                </section>
              </div>

              <aside className="flex flex-col gap-6 md:gap-8">
                <section className="rounded-2xl border border-[#ddd1b0] bg-[#f7efcf] p-7 md:p-10 lg:p-12 min-h-[320px]">
                  <p className="font-semibold text-[#1e1e1e] text-[29px] md:text-[34px] leading-tight mb-6 md:mb-7 max-w-[24ch]">
                    {product.nombre}
                  </p>

                  <div className="font-medium text-[#1e1e1e] text-[44px] md:text-[56px] tracking-[-0.5px] leading-none mb-6 md:mb-7">
                    {product.precio}
                  </div>

                  <div className="font-normal text-[#1e1e1e] text-2xl md:text-[30px] leading-tight">
                    Stock disponible: {product.stock}
                  </div>
                </section>

                <section className="rounded-2xl border border-[#ddd1b0] bg-[#f7efcf] p-6 md:p-8 lg:p-10">
                  <div className="font-semibold text-stone-900 text-[30px] md:text-[34px] leading-tight mb-5 md:mb-7">
                    Historial de estados
                  </div>

                  <div className="flex flex-col gap-3 md:gap-4 mb-8 md:mb-10">
                    {product.historialEstados.map((entry, idx) => (
                      <div key={idx} className="flex flex-col gap-1">
                        <div
                          className={`text-lg md:text-[23px] leading-tight ${
                            entry.orange
                              ? "font-bold text-orange-700"
                              : "font-medium text-stone-900"
                          }`}
                        >
                          {entry.label}
                        </div>
                        <div className="font-normal text-stone-500 text-base md:text-lg leading-tight">
                          {entry.fecha}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Enable / Disable button */}
                  <button
                    onClick={() => setShowConfirmModal(true)}
                    className="all-[unset] box-border w-full h-14 md:h-16 flex items-center justify-center bg-orange-700 rounded-xl cursor-pointer hover:bg-orange-800 transition-colors"
                  >
                    <span className="font-bold text-white text-lg md:text-2xl leading-tight whitespace-nowrap">
                      {isEnabled ? "Deshabilitar" : "Habilitar"}
                    </span>
                  </button>
                </section>
              </aside>
            </div>

            {showConfirmModal && product && (
              <div className="fixed inset-0 z-50 bg-[rgba(0,0,0,0.35)] flex items-center justify-center px-4">
                <div className="w-full max-w-md bg-[#f5ebc1] rounded-2xl border border-[#e6d6a8] px-4 py-[18px]">
                  <h2 className="text-stone-900 text-xl font-bold leading-7">
                    {isEnabled
                      ? "¿Deshabilitar producto?"
                      : "¿Habilitar producto?"}
                  </h2>
                  <p className="text-stone-600 text-[13px] leading-[19px] mt-1.5">
                    {isEnabled
                      ? "Confirmá esta acción sólo si querés ocultar el producto de la app"
                      : "Confirmá esta acción sólo si querés volver a mostrar el producto en la app"}
                  </p>

                  <div className="flex gap-2.5 mt-4">
                    <button
                      onClick={() => setShowConfirmModal(false)}
                      className="flex-1 h-[46px] rounded-[10px] border border-[#c2410c] bg-[#f5ebc1] flex items-center justify-center"
                    >
                      <span className="text-stone-900 text-sm font-medium">
                        Todavía no
                      </span>
                    </button>

                    <button
                      onClick={handleToggle}
                      className="flex-1 h-[46px] rounded-[10px] bg-[#c2410c] flex items-center justify-center"
                    >
                      <span className="text-white text-sm font-bold">
                        Sí, confirmar
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
