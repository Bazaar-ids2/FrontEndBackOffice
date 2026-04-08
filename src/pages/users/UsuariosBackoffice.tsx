import { useMemo, useState, useEffect, useLayoutEffect, useRef } from "react";
import { Header } from "@/components/layout/Header";

// APIs deshabilitadas temporalmente porque no existen en este entorno.
// import {
//   getUsers,
//   blockUser,
//   unblockUser,
// } from "@/services/usersService";
// import type { User } from "@/services/usersService";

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

const MIN_ROWS_PER_PAGE = 11;
const ESTIMATED_TABLE_HEADER_HEIGHT = 60;
const ESTIMATED_ROW_HEIGHT = 42;
const TABLE_TO_PAGINATION_GAP = 16;
const BOTTOM_PADDING = 8;

type UserStatus = "Activo" | "Bloqueado";

type User = {
  id: string;
  email: string;
  nombre: string;
  fecha: string;
  estado: UserStatus;
};

const IMAGE_BASE_USERS: User[] = [
  {
    id: "1",
    email: "juangomez81@gmail.com",
    nombre: "Juan Gomez",
    fecha: "21/05/2026",
    estado: "Activo",
  },
  {
    id: "2",
    email: "luciaperez12@gmail.com",
    nombre: "Lucía Pérez",
    fecha: "19/06/2026",
    estado: "Bloqueado",
  },
  {
    id: "3",
    email: "adminbazaar@gmail.com",
    nombre: "Admin",
    fecha: "07/04/2026",
    estado: "Activo",
  },
];

const TOTAL_MOCK_USERS = 952;

const MOCK_USERS: User[] = [
  ...IMAGE_BASE_USERS,
  ...Array.from(
    { length: TOTAL_MOCK_USERS - IMAGE_BASE_USERS.length },
    (_, idx) => {
      const index = idx + 4;
      const day = String((idx % 28) + 1).padStart(2, "0");
      const month = String((idx % 12) + 1).padStart(2, "0");
      const estado: UserStatus = idx % 2 === 0 ? "Activo" : "Bloqueado";
      return {
        id: String(index),
        email: `usuario${index}@gmail.com`,
        nombre: `Usuario ${index}`,
        fecha: `${day}/${month}/2026`,
        estado,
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

export const UsuariosBackoffice = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [appliedSearchTerm, setAppliedSearchTerm] = useState("");
  const [searchFilter, setSearchFilter] = useState<"nombre" | "email">(
    "nombre",
  );
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(MIN_ROWS_PER_PAGE);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [pendingActionUser, setPendingActionUser] = useState<User | null>(
    null,
  );
  const tableWrapperRef = useRef<HTMLDivElement | null>(null);
  const paginationRef = useRef<HTMLDivElement | null>(null);
  const sampleRowRef = useRef<HTMLDivElement | null>(null);

  /*
  Código de API comentado por backend inexistente:
  useEffect(() => {
    getUsers({ page: currentPage, limit: ROWS_PER_PAGE, search: searchTerm, filter: searchFilter });
  }, [currentPage, searchTerm, searchFilter]);

  const handleToggleBlock = async (user: User) => {
    if (user.estado === "Activo") await blockUser(user.id);
    else await unblockUser(user.id);
  };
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

      const computedRows = Math.floor(availableForRows / ESTIMATED_ROW_HEIGHT);
      const adjustedRows = Math.floor(availableForRows / rowHeight);

      const nextRows = Math.max(
        MIN_ROWS_PER_PAGE,
        Math.max(computedRows, adjustedRows),
      );

      setRowsPerPage(nextRows);
    };

    const rafId = window.requestAnimationFrame(updateRowsPerPage);
    window.addEventListener("resize", updateRowsPerPage);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", updateRowsPerPage);
    };
  }, [users.length, appliedSearchTerm, searchFilter]);

  const filteredUsers = useMemo(() => {
    const term = appliedSearchTerm.trim().toLowerCase();
    if (!term) return users;

    if (searchFilter === "email") {
      return users.filter((user) => user.email.toLowerCase().includes(term));
    }

    return users.filter((user) => user.nombre.toLowerCase().includes(term));
  }, [appliedSearchTerm, searchFilter, users]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / rowsPerPage),
  );

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedUsers = filteredUsers.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage,
  );

  const handleSearch = () => {
    setCurrentPage(1);
    setAppliedSearchTerm(searchTerm);
  };

  const resetSearch = () => {
    setSearchTerm("");
    setAppliedSearchTerm("");
    setCurrentPage(1);
  };

  const openConfirmModal = (user: User) => {
    setPendingActionUser(user);
  };

  const closeConfirmModal = () => {
    setPendingActionUser(null);
  };

  const confirmToggleBlock = () => {
    if (!pendingActionUser) return;

    setUsers((prevUsers) =>
      prevUsers.map((user) => {
        if (user.id !== pendingActionUser.id) return user;
        return {
          ...user,
          estado: user.estado === "Activo" ? "Bloqueado" : "Activo",
        };
      }),
    );

    closeConfirmModal();
  };

  const rows = Array.from(
    { length: rowsPerPage },
    (_, i) => paginatedUsers[i] ?? null,
  );

  const pages = buildPages(currentPage, totalPages);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header showNav />
      <div className="flex-1 bg-amber-100 w-full px-1 md:px-0 pb-4">
        <div className="w-full px-4 pt-5 pb-4 flex flex-wrap items-center gap-3">
          <div className="flex w-52 items-center bg-white rounded-lg border border-solid border-[#cac4d0]">
            <div className="relative inline-flex h-8 items-center justify-center gap-2 px-4 py-1.5 w-full">
              <select
                value={searchFilter}
                onChange={(e) =>
                  setSearchFilter(e.target.value as "nombre" | "email")
                }
                className="relative flex items-center w-full pr-5 font-semibold text-black text-[13px] tracking-[0] leading-[normal] bg-transparent border-none outline-none cursor-pointer appearance-none"
              >
                <option value="nombre">Buscar por Nombre</option>
                <option value="email">Buscar por Email</option>
              </select>

              <svg
                className="pointer-events-none absolute right-3 h-3 w-3 text-stone-700"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4.5 6.5L8 10L11.5 6.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <div className="relative flex max-w-[720px] w-[327px] h-[34px] items-center bg-[#ece6f0] rounded-[28px] overflow-hidden border border-solid border-black">
            <div className="flex items-center p-1 flex-1 self-stretch grow">
              <div className="flex items-center gap-2.5 px-5 py-0 flex-1 self-stretch grow rounded-[1px]">
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  placeholder="Buscar usuario"
                  className="relative flex items-center w-full pr-8 font-normal text-[#49454f] text-[13px] tracking-[0] leading-[normal] bg-transparent border-none outline-none placeholder-[#49454f]"
                />
              </div>
            </div>

            {(searchTerm || appliedSearchTerm) && (
              <button
                type="button"
                onClick={resetSearch}
                className="absolute right-3 h-5 w-5 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-700 hover:bg-stone-200/70 transition-colors"
                aria-label="Limpiar búsqueda"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 16 16"
                  fill="none"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <path
                    d="M4 4L12 12M12 4L4 12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
          </div>

          <button
            onClick={handleSearch}
            className="h-8 px-8 flex bg-orange-700 rounded-md items-center justify-center cursor-pointer hover:bg-orange-800 transition-colors"
          >
            <span className="font-bold text-white text-xs tracking-[0] leading-[normal]">
              Buscar
            </span>
          </button>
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

            {rows.map((row, rowIdx) =>
              row ? (
                <div
                  key={rowIdx}
                  ref={rowIdx === 0 ? sampleRowRef : null}
                  className="self-stretch w-full bg-white flex items-start"
                >
                  <Cell>{row.email}</Cell>
                  <Cell>{row.nombre}</Cell>
                  <Cell>{row.fecha}</Cell>
                  <Cell>{row.estado}</Cell>
                  <div className="flex flex-col items-start flex-1 self-stretch grow border-t border-t-solid border-l border-l-solid border-[#5b5b5b] bg-[#ffffff01]">
                    <div className="flex items-start px-3 py-2.5 self-stretch w-full">
                      {row.email === "adminbazaar@gmail.com" ? (
                        <div className="flex-1" />
                      ) : (
                        <button
                          onClick={() => openConfirmModal(row)}
                          className="text-orange-900 text-[22px] text-center leading-[16.9px] underline flex-1 font-normal tracking-[0] cursor-pointer"
                        >
                          {row.estado === "Activo" ? "Bloquear" : "Desbloquear"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyRow key={rowIdx} />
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
            className="justify-center px-3 py-2 rounded-lg inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-[#1e1e1e] text-base whitespace-nowrap">
              Siguiente
            </span>
            <ArrowRight className="!relative !w-4 !h-4 text-[#1e1e1e]" />
          </button>
        </div>

        {pendingActionUser && (
          <div className="fixed inset-0 z-50 bg-[rgba(0,0,0,0.35)] flex items-center justify-center px-4">
            <div className="w-full max-w-md bg-[#f5ebc1] rounded-2xl border border-[#e6d6a8] px-4 py-[18px]">
              <h2 className="text-stone-900 text-xl font-bold leading-7">
                {pendingActionUser.estado === "Activo"
                  ? "¿Bloquear usuario?"
                  : "¿Desbloquear usuario?"}
              </h2>
              <p className="text-stone-600 text-[13px] leading-[19px] mt-1.5">
                {pendingActionUser.estado === "Activo"
                  ? "Confirmá el bloqueo sólo si querés restringir el acceso de este usuario"
                  : "Confirmá el desbloqueo sólo si querés volver a habilitar el acceso de este usuario"}
              </p>

              <div className="flex gap-2.5 mt-4">
                <button
                  onClick={closeConfirmModal}
                  className="flex-1 h-[46px] rounded-[10px] border border-[#c2410c] bg-[#f5ebc1] flex items-center justify-center"
                >
                  <span className="text-stone-900 text-sm font-medium">
                    Todavía no
                  </span>
                </button>

                <button
                  onClick={confirmToggleBlock}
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
  return <EmptyRowWithRef />;
}

function EmptyRowWithRef() {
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
