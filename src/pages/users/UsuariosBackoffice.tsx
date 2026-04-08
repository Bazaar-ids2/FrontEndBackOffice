import { useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import {
  getUsers,
  blockUser,
  unblockUser,
} from "@/services/usersService";
import type { User } from "@/services/usersService";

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

const TABLE_HEADERS = [
  "Correo electrónico",
  "Nombre",
  "Fecha de registro",
  "Estado",
  "Acción",
];

const ROWS_PER_PAGE = 11;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  return [1, 2, 3, "...", total - 1, total];
}

export const UsuariosBackoffice = (): JSX.Element => {
  const [searchTerm, setSearchTerm] = useState("");
  const [searchFilter, setSearchFilter] = useState("nombre");
  const [currentPage, setCurrentPage] = useState(1);
  const [users, setUsers] = useState<User[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Fetch users when page changes
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await getUsers({
          page: currentPage,
          limit: ROWS_PER_PAGE,
          search: searchTerm,
          filter: searchFilter,
        });
        if (!cancelled) {
          setUsers(res.users);
          setTotalPages(res.totalPages);
        }
      } catch {
        if (!cancelled) setError("Error al cargar usuarios");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [currentPage]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearch = async () => {
    setCurrentPage(1);
    setLoading(true);
    setError("");
    try {
      const res = await getUsers({
        page: 1,
        limit: ROWS_PER_PAGE,
        search: searchTerm,
        filter: searchFilter,
      });
      setUsers(res.users);
      setTotalPages(res.totalPages);
    } catch {
      setError("Error al cargar usuarios");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBlock = async (user: User) => {
    setActionLoading(user.id);
    try {
      if (user.estado === "Activo") {
        await blockUser(user.id);
      } else {
        await unblockUser(user.id);
      }
      // Refetch current page
      const res = await getUsers({
        page: currentPage,
        limit: ROWS_PER_PAGE,
        search: searchTerm,
        filter: searchFilter,
      });
      setUsers(res.users);
      setTotalPages(res.totalPages);
    } catch {
      setError("Error al actualizar usuario");
    } finally {
      setActionLoading(null);
    }
  };

  const rows = Array.from(
    { length: ROWS_PER_PAGE },
    (_, i) => users[i] ?? null,
  );

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />

      <div className="flex-1 bg-amber-100 relative w-full min-h-[617px]">
        {/* Search filter dropdown */}
        <div className="flex w-44 items-center absolute top-5 left-[30px] bg-white rounded-lg border border-solid border-[#cac4d0]">
          <div className="inline-flex h-8 items-center justify-center gap-2 px-4 py-1.5 relative flex-[0_0_auto] w-full">
            <select
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="relative flex items-center w-full font-semibold text-black text-[13px] tracking-[0] leading-[normal] bg-transparent border-none outline-none cursor-pointer"
            >
              <option value="nombre">Buscar por Nombre</option>
              <option value="email">Buscar por Email</option>
              <option value="estado">Buscar por Estado</option>
            </select>
          </div>
        </div>

        {/* Search input */}
        <div className="flex max-w-[720px] w-[327px] h-[34px] items-center gap-1 absolute top-[19px] left-[220px] bg-[#ece6f0] rounded-[28px] overflow-hidden border border-solid border-black">
          <div className="flex items-center p-1 relative flex-1 self-stretch grow">
            <div className="flex items-center gap-2.5 px-5 py-0 relative flex-1 self-stretch grow rounded-[1px]">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="Buscar usuario"
                className="relative flex items-center w-full font-normal text-[#49454f] text-[13px] tracking-[0] leading-[normal] bg-transparent border-none outline-none placeholder-[#49454f]"
              />
            </div>
          </div>
        </div>

        {/* Search button */}
        <button
          onClick={handleSearch}
          disabled={loading}
          className="all-[unset] box-border absolute top-5 left-[47%] w-[8%] h-8 flex bg-orange-700 rounded-md items-center justify-center cursor-pointer hover:bg-orange-800 transition-colors disabled:opacity-60"
        >
          <span className="font-bold text-white text-xs tracking-[0] leading-[normal]">
            Buscar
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
              rows.map((row, rowIdx) =>
                row ? (
                  <div
                    key={rowIdx}
                    className="relative self-stretch w-full flex-[0_0_auto] bg-white flex items-start"
                  >
                    {/* Email */}
                    <Cell>{row.email}</Cell>
                    {/* Nombre */}
                    <Cell>{row.nombre}</Cell>
                    {/* Fecha */}
                    <Cell>{row.fecha}</Cell>
                    {/* Estado */}
                    <Cell>{row.estado}</Cell>
                    {/* Acción */}
                    <div className="flex flex-col items-start relative flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-[#ffffff01]">
                      <div className="flex items-start px-3 py-2.5 relative self-stretch w-full flex-[0_0_auto]">
                        {!row.esAdmin ? (
                          <button
                            onClick={() => handleToggleBlock(row)}
                            disabled={actionLoading === row.id}
                            className="text-orange-900 text-[13px] text-center leading-[16.9px] underline relative flex-1 mt-[-1.00px] font-normal tracking-[0] cursor-pointer disabled:opacity-50"
                          >
                            {actionLoading === row.id
                              ? "..."
                              : row.estado === "Activo"
                                ? "Bloquear"
                                : "Desbloquear"}
                          </button>
                        ) : (
                          <div className="flex-1" />
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <EmptyRow key={rowIdx} />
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
            className="justify-center px-3 py-2 rounded-lg opacity-50 inline-flex items-center gap-2 relative flex-[0_0_auto] disabled:cursor-not-allowed"
          >
            <ArrowLeft className="!relative !w-4 !h-4 text-[#757575]" />
            <span className="relative w-fit mt-[-1.00px] text-[#757575] text-base whitespace-nowrap">
              Anterior
            </span>
          </button>

          <div className="inline-flex items-center gap-1 relative flex-[0_0_auto]">
            {pages.map((page, idx) => (
              <button
                key={idx}
                onClick={() =>
                  typeof page === "number" && setCurrentPage(page)
                }
                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-normal tracking-[0] leading-[normal] ${
                  currentPage === page
                    ? "bg-orange-700 text-white"
                    : "text-[#1e1e1e] hover:bg-orange-100"
                } ${page === "..." ? "cursor-default hover:bg-transparent" : "cursor-pointer"}`}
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
