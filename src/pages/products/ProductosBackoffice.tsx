import {
  useState,
  useEffect,
  useMemo,
  useLayoutEffect,
  useRef,
} from "react";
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

const MIN_ROWS_PER_PAGE = 11;
const ESTIMATED_TABLE_HEADER_HEIGHT = 60;
const ESTIMATED_ROW_HEIGHT = 42;
const TABLE_TO_PAGINATION_GAP = 16;
const BOTTOM_PADDING = 8;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

function getAction(estado: Product["estado"]): "Deshabilitar" | "Habilitar" {
  return estado === "Deshabilitado" ? "Habilitar" : "Deshabilitar";
}

export const ProductosBackoffice = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(MIN_ROWS_PER_PAGE);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isToggling, setIsToggling] = useState(false);
  const [pendingActionProduct, setPendingActionProduct] =
    useState<Product | null>(null);
  const tableWrapperRef = useRef<HTMLDivElement | null>(null);
  const paginationRef = useRef<HTMLDivElement | null>(null);
  const sampleRowRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");
        const response = await getProducts();

        if (!cancelled) {
          setProducts(response.products);
          setCurrentPage(1);
        }
      } catch (err) {
        if (!cancelled) {
          setProducts([]);
          const message =
            err instanceof Error
              ? err.message
              : "No se pudieron cargar los productos";
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  useLayoutEffect(() => {
    const updateRowsPerPage = () => {
      const tableTop =
        tableWrapperRef.current?.getBoundingClientRect().top ?? 0;
      const paginationHeight = paginationRef.current?.offsetHeight ?? 48;
      const rowHeight =
        sampleRowRef.current?.getBoundingClientRect().height ??
        ESTIMATED_ROW_HEIGHT;

      const availableForRows =
        window.innerHeight -
        tableTop -
        paginationHeight -
        TABLE_TO_PAGINATION_GAP -
        BOTTOM_PADDING -
        ESTIMATED_TABLE_HEADER_HEIGHT;

      const nextRows = Math.max(
        MIN_ROWS_PER_PAGE,
        Math.floor(availableForRows / rowHeight),
      );

      setRowsPerPage(nextRows);
    };

    const rafId = window.requestAnimationFrame(updateRowsPerPage);
    window.addEventListener("resize", updateRowsPerPage);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateRowsPerPage);
    };
  }, [products.length]);

  const totalPages = Math.max(1, Math.ceil(products.length / rowsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedProducts = useMemo(
    () =>
      products.slice(
        (currentPage - 1) * rowsPerPage,
        currentPage * rowsPerPage,
      ),
    [products, currentPage, rowsPerPage],
  );

  const openConfirmModal = (product: Product) => {
    setPendingActionProduct(product);
  };

  const closeConfirmModal = () => {
    setPendingActionProduct(null);
  };

  const confirmToggleStatus = async () => {
    if (!pendingActionProduct) return;

    setIsToggling(true);
    setError("");

    try {
      let nextEstado: Product["estado"];

      if (getAction(pendingActionProduct.estado) === "Deshabilitar") {
        nextEstado = await disableProduct(pendingActionProduct.id);
      } else {
        nextEstado = await enableProduct(pendingActionProduct.id);
      }

      setProducts((prevProducts) =>
        prevProducts.map((product) => {
          if (product.id !== pendingActionProduct.id) return product;

          return {
            ...product,
            estado: nextEstado,
          };
        }),
      );

      closeConfirmModal();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "No se pudo cambiar el estado del producto";
      setError(message);
    } finally {
      setIsToggling(false);
    }
  };

  const rows = Array.from(
    { length: rowsPerPage },
    (_, i) => paginatedProducts[i] ?? null,
  );

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="flex-1 bg-amber-100 w-full px-1 md:px-0 pb-4">
        {loading && (
          <div className="w-full py-3 text-center text-stone-700 text-base">
            Cargando productos...
          </div>
        )}

        {error && (
          <div className="w-full py-3 text-center text-red-700 text-base">
            {error}
          </div>
        )}

        <div className="w-full" ref={tableWrapperRef}>
          <div className="flex flex-col items-start w-full bg-[#363636] rounded overflow-hidden border border-solid border-[#5b5b5b]">
            <div className="flex items-start self-stretch w-full">
              {TABLE_HEADERS.map((header) => (
                <div
                  key={header}
                  className="flex flex-col items-start flex-1 self-stretch grow bg-amber-500 border-t border-t-solid border-l border-l-solid border-[#5b5b5b]"
                >
                  <div className="flex items-start px-3 py-2.5 self-stretch w-full">
                    <div className="flex-1 font-semibold text-black text-3xl text-center tracking-[0] leading-[40px]">
                      {header}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {rows.map((row, idx) =>
              row ? (
                <div
                  key={row.id}
                  ref={idx === 0 ? sampleRowRef : null}
                  className="flex items-start self-stretch w-full bg-white"
                >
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
                  <div className="flex flex-col items-start flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-white">
                    <div className="flex items-start px-3 py-2.5 self-stretch w-full">
                      <button
                        onClick={() => openConfirmModal(row)}
                        disabled={isToggling}
                        className="text-orange-900 text-[22px] text-center leading-[16.9px] underline flex-1 font-normal tracking-[0] cursor-pointer"
                      >
                        {getAction(row.estado)}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyRow key={idx} />
              ),
            )}
          </div>
        </div>

        <div
          ref={paginationRef}
          className="inline-flex items-center gap-2 mt-4 justify-center w-full pb-2"
        >
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="justify-center px-3 py-2 rounded-lg opacity-50 inline-flex items-center gap-2 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="!relative !w-4 !h-4 text-[#757575]" />
            <span className="text-[#757575] text-base whitespace-nowrap">
              Anterior
            </span>
          </button>

          <div className="inline-flex items-center gap-1">
            {pages.map((page, idx) => (
              <button
                key={idx}
                onClick={() => typeof page === "number" && setCurrentPage(page)}
                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-normal tracking-[0] leading-[normal] ${
                  currentPage === page
                    ? "bg-orange-700 text-white"
                    : "text-[#1e1e1e] hover:bg-orange-100"
                }`}
                disabled={page === "..."}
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
            className="justify-center px-3 py-2 rounded-lg inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-[#1e1e1e] text-base whitespace-nowrap">
              Siguiente
            </span>
            <ArrowRight className="!relative !w-4 !h-4 text-[#1e1e1e]" />
          </button>
        </div>

        {pendingActionProduct && (
          <div className="fixed inset-0 z-50 bg-[rgba(0,0,0,0.35)] flex items-center justify-center px-4">
            <div className="w-full max-w-md bg-[#f5ebc1] rounded-2xl border border-[#e6d6a8] px-4 py-[18px]">
              <h2 className="text-stone-900 text-xl font-bold leading-7">
                {getAction(pendingActionProduct.estado) === "Deshabilitar"
                  ? "¿Deshabilitar producto?"
                  : "¿Habilitar producto?"}
              </h2>
              <p className="text-stone-600 text-[13px] leading-[19px] mt-1.5">
                {getAction(pendingActionProduct.estado) === "Deshabilitar"
                  ? "Confirmá esta acción sólo si querés ocultar el producto de la app"
                  : "Confirmá esta acción sólo si querés volver a mostrar el producto en la app"}
              </p>

              <div className="flex gap-2.5 mt-4">
                <button
                  onClick={closeConfirmModal}
                  disabled={isToggling}
                  className="flex-1 h-[46px] rounded-[10px] border border-[#c2410c] bg-[#f5ebc1] flex items-center justify-center"
                >
                  <span className="text-stone-900 text-sm font-medium">
                    Todavía no
                  </span>
                </button>

                <button
                  onClick={() => void confirmToggleStatus()}
                  disabled={isToggling}
                  className="flex-1 h-[46px] rounded-[10px] bg-[#c2410c] flex items-center justify-center"
                >
                  <span className="text-white text-sm font-bold">
                    {isToggling ? "Confirmando..." : "Sí, confirmar"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start relative flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-[#ffffff01]">
      <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
        <div className="text-black text-sm leading-[18px] relative flex-1 mt-[-1.00px] font-normal tracking-[0]">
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
