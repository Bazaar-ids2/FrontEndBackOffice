import { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";

// APIs deshabilitadas temporalmente porque no existen en este entorno.
// import { getOrders } from "@/services/ordersService";
// import type { Order, OrderStatus } from "@/services/ordersService";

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

const TABLE_HEADERS = ["ID", "Comprador", "Fecha", "Estado", "Monto total"];

type OrderStatus =
  | "Pendiente de pago"
  | "Confirmada"
  | "En preparación"
  | "Enviada"
  | "Entregada"
  | "Pago rechazado"
  | "Cancelada"
  | "Reembolso en proceso"
  | "Reembolso completado";

type Order = {
  id: string;
  comprador: string;
  fecha: string;
  estado: OrderStatus;
  monto: string;
};

const ORDER_STATES: OrderStatus[] = [
  "Pendiente de pago",
  "Confirmada",
  "En preparación",
  "Enviada",
  "Entregada",
  "Pago rechazado",
  "Cancelada",
  "Reembolso en proceso",
  "Reembolso completado",
];

const MIN_ROWS_PER_PAGE = 11;
const ESTIMATED_TABLE_HEADER_HEIGHT = 60;
const ESTIMATED_ROW_HEIGHT = 42;
const TABLE_TO_PAGINATION_GAP = 16;
const BOTTOM_PADDING = 8;
const MOCK_ORDER_DETAIL_ID = "SAK-3251";

const IMAGE_BASE_ORDERS: Order[] = [
  {
    id: "SAK-3251",
    comprador: "juangomez81@gmail.com",
    fecha: "21/05/2026",
    estado: "Cancelada",
    monto: "$649.194,23",
  },
  {
    id: "GAT-7285",
    comprador: "luciaperez12@gmail.com",
    fecha: "19/06/2026",
    estado: "Pendiente de pago",
    monto: "$21.019,01",
  },
  {
    id: "OKD-5195",
    comprador: "adminbazaar@gmail.com",
    fecha: "07/04/2026",
    estado: "Entregada",
    monto: "$61.913",
  },
];

const TOTAL_MOCK_ORDERS = 742;

const MOCK_ORDERS: Order[] = [
  ...IMAGE_BASE_ORDERS,
  ...Array.from(
    { length: TOTAL_MOCK_ORDERS - IMAGE_BASE_ORDERS.length },
    (_, idx) => {
      const index = idx + 4;
      const day = String((idx % 28) + 1).padStart(2, "0");
      const month = String((idx % 12) + 1).padStart(2, "0");
      const estado =
        ORDER_STATES[idx % ORDER_STATES.length] ?? "Pendiente de pago";
      return {
        id: `ORD-${String(index).padStart(4, "0")}`,
        comprador: `comprador${index}@gmail.com`,
        fecha: `${day}/${month}/2026`,
        estado,
        monto: `$${(index * 10371).toLocaleString("es-AR")}`,
      };
    },
  ),
];

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

export const OrdenesBackoffice = () => {
  const navigate = useNavigate();
  const [rowsPerPage, setRowsPerPage] = useState(MIN_ROWS_PER_PAGE);
  const [filterEstado, setFilterEstado] = useState("");
  const [searchId, setSearchId] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [orders] = useState<Order[]>(MOCK_ORDERS);
  const tableWrapperRef = useRef<HTMLDivElement | null>(null);
  const paginationRef = useRef<HTMLDivElement | null>(null);
  const sampleRowRef = useRef<HTMLDivElement | null>(null);

  /*
  Código de API comentado por backend inexistente:
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await getOrders({
          page: currentPage,
          limit: rowsPerPage,
          estado: filterEstado,
        });
        if (!cancelled) {
          setOrders(res.orders);
        }
      } catch {
        if (!cancelled) setError("Error al cargar órdenes");
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentPage, filterEstado, rowsPerPage]);
  */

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
  }, [orders.length]);

  const handleFilterChange = (estado: string) => {
    setFilterEstado(estado);
    setCurrentPage(1);
  };

  const handleVerDetalle = () => {
    if (!searchId.trim()) return;
    navigate(`/orders/${MOCK_ORDER_DETAIL_ID}`);
  };

  const handleOpenMockDetail = () => {
    navigate(`/orders/${MOCK_ORDER_DETAIL_ID}`);
  };

  const filteredOrders = useMemo(() => {
    if (!filterEstado) return orders;
    return orders.filter((order) => order.estado === filterEstado);
  }, [orders, filterEstado]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / rowsPerPage));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const rows = Array.from(
    { length: rowsPerPage },
    (_, i) => paginatedOrders[i] ?? null,
  );

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="flex-1 bg-amber-100 w-full px-1 md:px-0 pb-4">
        <div className="w-full px-4 pt-5 pb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-44 items-center bg-white rounded-lg border border-solid border-[#cac4d0]">
            <div className="inline-flex h-8 items-center justify-between gap-2 px-4 py-1.5 relative flex-1">
              <select
                value={filterEstado}
                onChange={(e) => handleFilterChange(e.target.value)}
                className="relative flex items-center w-full font-semibold text-[#757575] text-[13px] tracking-[0] leading-[normal] bg-transparent border-none outline-none cursor-pointer appearance-none"
              >
                <option value="">Filtrar estado</option>
                {ORDER_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <svg
                className="w-4 h-4 text-[#757575] pointer-events-none flex-shrink-0"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex w-[158px] h-[34px] items-center bg-[#ece6f0] rounded-[28px] overflow-hidden border border-solid border-black">
              <div className="flex items-center p-1 flex-1 self-stretch grow">
                <div className="flex items-center gap-2.5 px-5 py-0 flex-1 self-stretch grow rounded-[1px]">
                  <input
                    type="text"
                    value={searchId}
                    onChange={(e) => setSearchId(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleVerDetalle()}
                    placeholder="Ingresar ID"
                    className="relative flex items-center w-full font-normal text-[#49454f] text-[13px] tracking-[0] leading-[normal] bg-transparent border-none outline-none placeholder-[#49454f]"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleVerDetalle}
              disabled={!searchId.trim()}
              className="h-8 px-7 flex items-center justify-center bg-[#c2410c] rounded-md opacity-100 transition-colors hover:bg-[#9a3412] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="font-bold text-white text-xs tracking-[0] leading-[normal]">
                Ver detalle
              </span>
            </button>
          </div>
        </div>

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
                    className="self-stretch w-full bg-white flex items-start"
                  >
                    <Cell>
                      <button
                        type="button"
                        onClick={handleOpenMockDetail}
                        className="text-[#0800ff] underline hover:opacity-75 transition-opacity"
                      >
                        {row.id}
                      </button>
                    </Cell>
                    <Cell>{row.comprador}</Cell>
                    <Cell>{row.fecha}</Cell>
                    <Cell>{row.estado}</Cell>
                    <div className="flex flex-col items-start flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-white">
                      <div className="flex items-start px-3 py-2.5 self-stretch w-full">
                        <div className="text-black text-sm leading-[18px] flex-1 font-normal tracking-[0]">
                          {row.monto}
                        </div>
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
                onClick={() =>
                  typeof page === "number" && setCurrentPage(page)
                }
                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-normal tracking-[0] leading-[normal] ${
                  currentPage === page
                    ? "bg-orange-700 text-white"
                    : page === "..."
                      ? "text-[#1e1e1e] cursor-default hover:bg-transparent"
                      : "text-[#1e1e1e] hover:bg-orange-100 cursor-pointer"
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
    <div className="relative self-stretch w-full flex-[0_0_auto] bg-white flex items-start">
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
