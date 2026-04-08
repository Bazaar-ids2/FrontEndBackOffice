import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { getOrders } from "@/services/ordersService";
import type { Order, OrderStatus } from "@/services/ordersService";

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

const ROWS_PER_PAGE = 11;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  return [1, 2, 3, "...", total - 1, total];
}

export const OrdenesBackoffice = (): JSX.Element => {
  const navigate = useNavigate();
  const [filterEstado, setFilterEstado] = useState("");
  const [searchId, setSearchId] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getOrders({
          page: currentPage,
          limit: ROWS_PER_PAGE,
          estado: filterEstado,
        });
        if (!cancelled) {
          setOrders(res.orders);
          setTotalPages(res.totalPages);
        }
      } catch {
        if (!cancelled) setError("Error al cargar órdenes");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentPage, filterEstado]);

  const handleFilterChange = (estado: string) => {
    setFilterEstado(estado);
    setCurrentPage(1);
  };

  const handleVerDetalle = () => {
    const trimmed = searchId.trim();
    if (trimmed) navigate(`/orders/${trimmed}`);
  };

  const rows = Array.from(
    { length: ROWS_PER_PAGE },
    (_, i) => orders[i] ?? null,
  );

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="flex-1 bg-amber-100 relative w-full min-h-[617px]">
        {/* Filter by status */}
        <div className="flex w-44 items-center absolute top-5 left-[30px] bg-white rounded-lg border border-solid border-[#cac4d0]">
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

        {/* Search by ID */}
        <div className="flex max-w-[720px] w-[158px] h-[34px] items-center gap-1 absolute top-[19px] left-[901px] bg-[#ece6f0] rounded-[28px] overflow-hidden border border-solid border-black">
          <div className="flex items-center p-1 relative flex-1 self-stretch grow">
            <div className="flex items-center gap-2.5 px-5 py-0 relative flex-1 self-stretch grow rounded-[1px]">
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

        {/* Ver detalle button */}
        <button
          onClick={handleVerDetalle}
          disabled={!searchId.trim()}
          className="all-[unset] box-border absolute top-5 left-[89.67%] w-[8.42%] h-8 flex items-center justify-center bg-[#c2410c61] rounded-md cursor-pointer hover:bg-[#c2410c80] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <span className="font-bold text-white text-xs tracking-[0] leading-[normal]">
            Ver detalle
          </span>
        </button>

        {/* Error */}
        {error && (
          <div className="absolute top-[62px] left-[30px] text-red-600 text-xs">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="flex-col w-[1200px] absolute top-[73px] left-0 flex items-start">
          <div className="flex flex-col items-start relative self-stretch w-full flex-[0_0_auto] bg-[#363636] rounded overflow-hidden border border-solid border-[#5b5b5b]">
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
                    className="relative self-stretch w-full flex-[0_0_auto] bg-white flex items-start"
                  >
                    {/* ID — link al detalle */}
                    <Cell>
                      <Link
                        to={`/orders/${row.id}`}
                        className="text-[#0800ff] underline hover:opacity-75 transition-opacity"
                      >
                        {row.id}
                      </Link>
                    </Cell>
                    <Cell>{row.comprador}</Cell>
                    <Cell>{row.fecha}</Cell>
                    <Cell>{row.estado}</Cell>
                    {/* Monto — ligeramente mayor */}
                    <div className="flex flex-col items-start relative flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-white">
                      <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
                        <div className="text-black text-[13px] leading-[16.9px] relative flex-1 mt-[-1.00px] font-normal tracking-[0]">
                          {row.monto}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyRow key={idx} />
                ),
              )
            )}
          </div>
        </div>

        {/* Pagination */}
        <div className="inline-flex items-center gap-2 absolute top-[566px] left-[340px]">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="justify-center px-3 py-2 rounded-lg opacity-50 inline-flex items-center gap-2 relative flex-[0_0_auto] disabled:cursor-not-allowed hover:opacity-70 transition-opacity"
          >
            <ArrowLeft className="relative w-4 h-4 text-[#757575]" />
            <span className="relative w-fit mt-[-1.00px] text-[#757575] text-base whitespace-nowrap">
              Anterior
            </span>
          </button>

          <div className="inline-flex items-center gap-2 relative flex-[0_0_auto]">
            {pages.map((page, idx) => (
              <button
                key={idx}
                onClick={() =>
                  typeof page === "number" && setCurrentPage(page)
                }
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-sm font-normal tracking-[0] leading-[normal] transition-colors ${
                  currentPage === page
                    ? "bg-amber-500 text-white font-semibold"
                    : page === "..."
                      ? "text-[#1e1e1e] cursor-default"
                      : "text-[#1e1e1e] hover:bg-amber-100 cursor-pointer"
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
            className="justify-center px-3 py-2 rounded-lg inline-flex items-center gap-2 relative flex-[0_0_auto] disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-70 transition-opacity"
          >
            <span className="relative w-fit mt-[-1.00px] text-[#1e1e1e] text-base whitespace-nowrap">
              Siguiente
            </span>
            <ArrowRight className="relative w-4 h-4 text-[#1e1e1e]" />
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
