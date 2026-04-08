import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import {
  getProducts,
  disableProduct,
  enableProduct,
} from "@/services/productsService";
import type { Product } from "@/services/productsService";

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

const ArrowRight = ({ className }: { className?: string }) => (
  <svg
    className={className}
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 16 16"
    fill="none"
  >
    <path
      d="M6 4L10 8L6 12"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const TABLE_HEADERS = ["Nombre", "Vendedor", "Precio", "Estado", "Acción"];

const ROWS_PER_PAGE = 13;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  return [1, 2, 3, "...", total - 1, total];
}

function getAction(estado: Product["estado"]): "Deshabilitar" | "Habilitar" {
  return estado === "Deshabilitado" ? "Habilitar" : "Deshabilitar";
}

export const ProductosBackoffice = (): JSX.Element => {
  const [currentPage, setCurrentPage] = useState(1);
  const [products, setProducts] = useState<Product[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getProducts({ page: currentPage, limit: ROWS_PER_PAGE });
        if (!cancelled) {
          setProducts(res.products);
          setTotalPages(res.totalPages);
        }
      } catch {
        if (!cancelled) setError("Error al cargar productos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentPage]);

  const handleToggle = async (product: Product) => {
    setActionLoading(product.id);
    try {
      if (getAction(product.estado) === "Deshabilitar") {
        await disableProduct(product.id);
      } else {
        await enableProduct(product.id);
      }
      const res = await getProducts({ page: currentPage, limit: ROWS_PER_PAGE });
      setProducts(res.products);
      setTotalPages(res.totalPages);
    } catch {
      setError("Error al actualizar producto");
    } finally {
      setActionLoading(null);
    }
  };

  const rows = Array.from(
    { length: ROWS_PER_PAGE },
    (_, i) => products[i] ?? null,
  );

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="flex-1 bg-amber-100 relative w-full min-h-[617px]">
        {/* Error */}
        {error && (
          <div className="absolute top-2 left-[30px] text-red-600 text-xs z-10">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="flex flex-col w-[1200px] items-start absolute top-0 left-0 bg-[#363636] rounded overflow-hidden border border-solid border-[#5b5b5b]">
          {/* Header row */}
          <div className="flex items-start relative self-stretch w-full flex-[0_0_auto]">
            {TABLE_HEADERS.map((header) => (
              <div
                key={header}
                className="flex flex-col items-start relative flex-1 self-stretch grow bg-amber-500 border-t border-t-solid border-l border-l-solid border-[#5b5b5b]"
              >
                <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
                  <div className="relative flex-1 mt-[-1.00px] font-semibold text-black text-xl text-center tracking-[0] leading-[26px]">
                    {header}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Data rows */}
          {loading ? (
            <div className="w-full py-8 flex items-center justify-center bg-white">
              <span className="text-stone-500 text-sm">Cargando...</span>
            </div>
          ) : (
            rows.map((row, idx) =>
              row ? (
                <div
                  key={row.id}
                  className="flex items-start relative self-stretch w-full flex-[0_0_auto] bg-white"
                >
                  {/* Nombre — navega al detalle */}
                  <Cell>
                    <Link
                      to={`/products/${row.id}`}
                      className="text-[#0800ff] underline hover:opacity-75 transition-opacity"
                    >
                      {row.nombre}
                    </Link>
                  </Cell>
                  <Cell>{row.vendedor}</Cell>
                  <Cell>{row.precio}</Cell>
                  <Cell>{row.estado}</Cell>
                  {/* Acción */}
                  <div className="flex flex-col items-start relative flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-white">
                    <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
                      <button
                        onClick={() => handleToggle(row)}
                        disabled={actionLoading === row.id}
                        className="text-orange-900 text-[13px] text-center leading-[16.9px] underline relative flex-1 mt-[-1.00px] font-normal tracking-[0] cursor-pointer hover:opacity-75 transition-opacity disabled:opacity-50"
                      >
                        {actionLoading === row.id
                          ? "..."
                          : getAction(row.estado)}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyRow key={idx} />
              ),
            )
          )}
        </div>

        {/* Pagination */}
        <div className="inline-flex items-center gap-2 absolute top-[566px] left-[340px]">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="justify-center px-3 py-2 rounded-lg opacity-50 inline-flex items-center gap-2 relative flex-[0_0_auto] disabled:cursor-not-allowed"
          >
            <ArrowLeft className="!relative !w-4 !h-4 text-[#757575]" />
            <span className="relative w-fit mt-[-1.00px] text-[#757575] text-base whitespace-nowrap">
              Anterior
            </span>
          </button>

          <div className="inline-flex items-center gap-2 relative flex-[0_0_auto]">
            {pages.map((page, idx) => (
              <button
                key={idx}
                onClick={() => typeof page === "number" && setCurrentPage(page)}
                className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-normal tracking-[0] leading-[normal] transition-colors ${
                  currentPage === page
                    ? "bg-amber-500 text-black font-semibold"
                    : typeof page === "number"
                      ? "text-[#1e1e1e] hover:bg-amber-200"
                      : "text-[#1e1e1e] cursor-default"
                }`}
              >
                {page}
              </button>
            ))}
          </div>

          <button
            onClick={() =>
              setCurrentPage((p) => Math.min(totalPages, p + 1))
            }
            disabled={currentPage === totalPages}
            className="justify-center px-3 py-2 rounded-lg inline-flex items-center gap-2 relative flex-[0_0_auto] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="relative w-fit mt-[-1.00px] text-[#1e1e1e] text-base whitespace-nowrap">
              Siguiente
            </span>
            <ArrowRight className="!relative !w-4 !h-4 text-[#1e1e1e]" />
          </button>
        </div>
      </div>
    </div>
  );
};

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start relative flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-[#ffffff01]">
      <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
        <div className="text-black text-xs leading-[15.6px] relative flex-1 mt-[-1.00px] font-normal tracking-[0]">
          {children}
        </div>
      </div>
    </div>
  );
}

function EmptyRow() {
  return (
    <div className="flex items-start relative self-stretch w-full flex-[0_0_auto] bg-white">
      {[0, 1, 2, 3, 4].map((colIdx) => (
        <div
          key={colIdx}
          className="flex flex-col items-start relative flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-[#ffffff01]"
        >
          <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
            <div className="text-white text-xs leading-[15.6px] relative flex-1 mt-[-1.00px] font-normal tracking-[0]">
              &nbsp;
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
