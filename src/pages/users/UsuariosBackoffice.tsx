import { useMemo, useState, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import {
  getUsers,
  blockUser,
  unblockUser,
  promoteUser,
  demoteUser,
  User as ServiceUser,
} from "@/services/usersService";

// ─── Types ────────────────────────────────────────────────────────────────────
type UserStatus = "Activo" | "Bloqueado";
type User = { id: string; email: string; nombre: string; fecha: string; estado: UserStatus; esAdmin?: boolean };

// ─── Mock data ────────────────────────────────────────────────────────────────
const IMAGE_BASE_USERS: User[] = [
  { id: "1", email: "juangomez81@gmail.com",  nombre: "Juan Gomez",   fecha: "21/05/2026", estado: "Activo" },
  { id: "2", email: "luciaperez12@gmail.com", nombre: "Lucía Pérez",  fecha: "19/06/2026", estado: "Bloqueado" },
  { id: "3", email: "adminbazaar@gmail.com",  nombre: "Admin",        fecha: "07/04/2026", estado: "Activo" },
];
const MOCK_USERS: User[] = [
  ...IMAGE_BASE_USERS,
  ...Array.from({ length: 949 }, (_, i) => ({
    id: String(i + 4),
    email: `usuario${i + 4}@gmail.com`,
    nombre: `Usuario ${i + 4}`,
    fecha: `${String((i % 28) + 1).padStart(2, "0")}/${String((i % 12) + 1).padStart(2, "0")}/2026`,
    estado: (i % 2 === 0 ? "Activo" : "Bloqueado") as UserStatus,
  })),
];

const ROWS_PER_PAGE = 12;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ estado }: { estado: UserStatus }) {
  const active = estado === "Activo";
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={
        active
          ? { background: "#dcfce7", color: "#166534" }
          : { background: "#fee2e2", color: "#991b1b" }
      }
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ background: active ? "#16a34a" : "#dc2626" }}
      />
      {estado}
    </span>
  );
}

// ─── Avatar initials ──────────────────────────────────────────────────────────
function Avatar({ nombre }: { nombre: string }) {
  const initials = nombre.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const colors = ["#f59e0b","#c2410c","#7c3aed","#0891b2","#059669"];
  const bg = colors[nombre.charCodeAt(0) % colors.length];
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold flex-shrink-0"
      style={{ background: bg }}
    >
      {initials}
    </div>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export const UsuariosBackoffice = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [searchFilter, setSearchFilter] = useState<"nombre" | "email">("nombre");
  const [currentPage, setCurrentPage] = useState(1);
  const [users, setUsers] = useState<User[]>(MOCK_USERS);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<User | null>(null);

  const filtered = useMemo(() => {
    const t = appliedSearch.trim().toLowerCase();
    if (!t) return users;
    return users.filter(u =>
      searchFilter === "email" ? u.email.toLowerCase().includes(t) : u.nombre.toLowerCase().includes(t)
    );
  }, [appliedSearch, searchFilter, users]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  const paginated = filtered.slice((currentPage - 1) * ROWS_PER_PAGE, currentPage * ROWS_PER_PAGE);
  const pages = buildPages(currentPage, totalPages);

  const handleSearch = () => { setCurrentPage(1); setAppliedSearch(searchTerm); };
  const resetSearch  = () => { setSearchTerm(""); setAppliedSearch(""); setCurrentPage(1); };

  useEffect(() => {
    // fetch users when component mounts or filters change
    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getUsers({ page: currentPage, limit: ROWS_PER_PAGE, search: appliedSearch });
        if (!mounted) return;
        // normalize server user shape if needed
        const normalized: User[] = res.users.map((u: any) => ({
          id: String(u.id),
          email: u.email ?? u.email,
          nombre: u.name ?? u.nombre ?? u.email,
          fecha: u.fecha ?? new Date().toLocaleDateString(),
          estado: u.is_blocked ? "Bloqueado" : "Activo",
          esAdmin: !!u.is_admin,
        }));
        setUsers(normalized);
      } catch (err) {
        // fallback: keep mock users
      } finally {
        setLoading(false);
      }
    };
    load();
    return () => { mounted = false; };
  }, [currentPage, appliedSearch]);

  const confirmToggle = async () => {
    if (!pendingUser) return;
    setActionLoading(pendingUser.id);
    try {
      if (pendingUser.estado === "Activo") {
        await blockUser(pendingUser.id);
      } else {
        await unblockUser(pendingUser.id);
      }
      // refresh list (simple: refetch)
      const res = await getUsers({ page: currentPage, limit: ROWS_PER_PAGE, search: appliedSearch });
      const normalized: User[] = res.users.map((u: any) => ({
        id: String(u.id),
        email: u.email ?? u.email,
        nombre: u.name ?? u.nombre ?? u.email,
        fecha: u.fecha ?? new Date().toLocaleDateString(),
        estado: u.is_blocked ? "Bloqueado" : "Activo",
        esAdmin: !!u.is_admin,
      }));
      setUsers(normalized);
    } catch (err) {
      // ignore for now
    } finally {
      setActionLoading(null);
      setPendingUser(null);
    }
  };

  const handlePromote = async (u: User) => {
    setActionLoading(u.id);
    try {
      await promoteUser(u.id);
      const res = await getUsers({ page: currentPage, limit: ROWS_PER_PAGE, search: appliedSearch });
      const normalized: User[] = res.users.map((x: any) => ({
        id: String(x.id),
        email: x.email ?? x.email,
        nombre: x.name ?? x.nombre ?? x.email,
        fecha: x.fecha ?? new Date().toLocaleDateString(),
        estado: x.is_blocked ? "Bloqueado" : "Activo",
        esAdmin: !!x.is_admin,
      }));
      setUsers(normalized);
    } catch (err) {
      // noop
    } finally {
      setActionLoading(null);
    }
  };

  const handleDemote = async (u: User) => {
    setActionLoading(u.id);
    try {
      await demoteUser(u.id);
      const res = await getUsers({ page: currentPage, limit: ROWS_PER_PAGE, search: appliedSearch });
      const normalized: User[] = res.users.map((x: any) => ({
        id: String(x.id),
        email: x.email ?? x.email,
        nombre: x.name ?? x.nombre ?? x.email,
        fecha: x.fecha ?? new Date().toLocaleDateString(),
        estado: x.is_blocked ? "Bloqueado" : "Activo",
        esAdmin: !!x.is_admin,
      }));
      setUsers(normalized);
    } catch (err) {
      // noop
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-amber-50">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full">
        {/* ── Toolbar ──────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          {/* Filter select */}
          <div className="relative">
            <select
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value as "nombre" | "email")}
              className="h-9 pl-3 pr-8 rounded-lg border border-stone-300 bg-white text-sm text-stone-700 font-medium shadow-sm cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            >
              <option value="nombre">Nombre</option>
              <option value="email">Email</option>
            </select>
            <svg className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-500" viewBox="0 0 16 16" fill="none">
              <path d="M4.5 6.5L8 10L11.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

          {/* Search input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="Buscar usuario..."
              className="h-9 w-full pl-9 pr-8 rounded-lg border border-stone-300 bg-white text-sm text-stone-800 shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            />
            {(searchTerm || appliedSearch) && (
              <button onClick={resetSearch} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            )}
          </div>

          <button
            onClick={handleSearch}
            className="h-9 px-5 rounded-lg bg-orange-700 text-white text-sm font-semibold hover:bg-orange-800 transition-colors shadow-sm"
          >
            Buscar
          </button>

          <span className="ml-auto text-xs text-stone-500 font-medium">
            {filtered.length.toLocaleString("es-AR")} usuarios
          </span>
        </div>

        {/* ── Table card ───────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-200 bg-stone-50">
                {["Correo electrónico", "Nombre", "Fecha de registro", "Estado", "Acción"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wide whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {paginated.map((row, i) => (
                <tr key={row.id} className="group hover:bg-amber-50 transition-colors" style={{ animationDelay: `${i * 20}ms` }}>
                  <td className="px-4 py-3 text-stone-600 font-mono text-xs">{row.email}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Avatar nombre={row.nombre} />
                      <span className="text-stone-800 font-medium">{row.nombre}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-stone-500 tabular-nums">{row.fecha}</td>
                  <td className="px-4 py-3">
                    <StatusBadge estado={row.estado} />
                  </td>
                  <td className="px-4 py-3">
                    {row.email === "adminbazaar@gmail.com" ? (
                      <span className="text-xs text-stone-400 italic">sin acción</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setPendingUser(row)}
                          disabled={!!actionLoading}
                          className={`text-xs font-semibold px-3 py-1 rounded-lg border transition-colors ${
                            row.estado === "Activo"
                              ? "border-red-200 text-red-700 hover:bg-red-50"
                              : "border-green-200 text-green-700 hover:bg-green-50"
                          }`}
                        >
                          {row.estado === "Activo" ? "Bloquear" : "Desbloquear"}
                        </button>

                        <button
                          onClick={() => row.esAdmin ? handleDemote(row) : handlePromote(row)}
                          disabled={!!actionLoading}
                          className="text-xs px-2 py-1 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100"
                        >
                          {row.esAdmin ? "Demote" : "Promote"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {paginated.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-stone-400 text-sm">
                    No se encontraron usuarios
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ───────────────────────────────────────── */}
        <div className="flex items-center justify-between mt-4 px-1">
          <span className="text-xs text-stone-500">
            Página {currentPage} de {totalPages}
          </span>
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
      </div>

      {/* ── Confirm modal ────────────────────────────────────────── */}
      {pendingUser && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-stone-900 text-lg font-bold mb-1">
              {pendingUser.estado === "Activo" ? "¿Bloquear usuario?" : "¿Desbloquear usuario?"}
            </h2>
            <p className="text-stone-500 text-sm mb-5">
              {pendingUser.estado === "Activo"
                ? `${pendingUser.nombre} perderá acceso a la plataforma.`
                : `${pendingUser.nombre} recuperará acceso a la plataforma.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPendingUser(null)}
                className="flex-1 h-10 rounded-xl border border-stone-300 text-stone-700 text-sm font-medium hover:bg-stone-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={confirmToggle}
                className={`flex-1 h-10 rounded-xl text-white text-sm font-semibold transition-colors ${
                  pendingUser.estado === "Activo" ? "bg-red-600 hover:bg-red-700" : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {pendingUser.estado === "Activo" ? "Sí, bloquear" : "Sí, desbloquear"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
