import { useMemo, useState, useEffect, useCallback } from "react";
import { Header } from "@/components/layout/Header";
import {
  getUsers,
  blockUser,
  unblockUser,
  promoteUser,
  demoteUser,
  User,
} from "@/services/usersService";
import { getCurrentUserEmail } from "@/services/authService";

// ─── Toast ────────────────────────────────────────────────────────────────────
type ToastType = "success" | "error";
interface Toast { id: number; message: string; type: ToastType; }

function ToastNotification({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000);
    return () => clearTimeout(t);
  }, [onDismiss]);

  const isSuccess = toast.type === "success";
  return (
    <div
      className="fixed bottom-6 left-1/2 z-[100] px-5 py-3.5 rounded-xl shadow-2xl flex items-center gap-3 min-w-[300px] max-w-[420px]"
      style={{
        transform: "translateX(-50%)",
        background: isSuccess ? "#166534" : "#991b1b",
        color: "#fff",
        animation: "slideUpToast 0.3s cubic-bezier(0.34, 1.4, 0.64, 1) both",
      }}
    >
      <span className="flex-shrink-0">
        {isSuccess ? (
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
      <button onClick={onDismiss} className="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity ml-1" aria-label="Cerrar">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

// ─── Skeleton loader ──────────────────────────────────────────────────────────
function TableSkeleton({ cols, rows = 8 }: { cols: number; rows?: number }) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm overflow-hidden overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/60">
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="px-4 py-3.5">
                <div className="skeleton h-2.5 rounded-full" style={{ width: `${48 + i * 14}px` }} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
          {Array.from({ length: rows }).map((_, row) => (
            <tr key={row}>
              {Array.from({ length: cols }).map((_, col) => (
                <td key={col} className="px-4 py-4">
                  <div className="skeleton h-3 rounded-full" style={{ width: `${48 + (col * 19 + row * 13) % 44}%` }} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
function EmptyTableState({ colSpan }: { colSpan: number }) {
  return (
    <tr>
      <td colSpan={colSpan}>
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-14 h-14 bg-stone-100 dark:bg-stone-800 rounded-2xl flex items-center justify-center">
            <svg className="w-7 h-7 text-stone-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-stone-500 dark:text-stone-400">No se encontraron usuarios</p>
          <p className="text-xs text-stone-400 dark:text-stone-500">Intentá con otro nombre o email</p>
        </div>
      </td>
    </tr>
  );
}

const ROWS_PER_PAGE = 12;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

// ─── Sub-components ───────────────────────────────────────────────────────────
function StatusBadge({ estado }: { estado: User["estado"] }) {
  const active = estado === "Activo";
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
      style={active ? { background: "#dcfce7", color: "#166534" } : { background: "#fee2e2", color: "#991b1b" }}
    >
      <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: active ? "#16a34a" : "#dc2626" }} />
      {estado}
    </span>
  );
}

function RoleBadge({ esAdmin }: { esAdmin: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide uppercase"
      style={
        esAdmin
          ? { background: "#fef3c7", color: "#d97706", border: "1px solid #fde68a" }
          : { background: "#f3f4f6", color: "#6b7280", border: "1px solid #e5e7eb" }
      }
    >
      {esAdmin ? "★ Admin" : "Usuario"}
    </span>
  );
}

function Avatar({ nombre }: { nombre: string }) {
  const initials = nombre.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const colors = ["#f59e0b", "#c2410c", "#7c3aed", "#0891b2", "#059669"];
  const bg = colors[nombre.charCodeAt(0) % colors.length] ?? "#f59e0b";
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-black flex-shrink-0 shadow-sm"
      style={{ background: bg }}
    >
      {initials}
    </div>
  );
}

// ─── Action button ─────────────────────────────────────────────────────────────
function ActionBtn({ label, color, onClick, disabled }: { label: string; color: "red" | "green" | "blue" | "orange"; onClick: () => void; disabled?: boolean }) {
  const styles = {
    red:    "text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 border-red-200 dark:border-red-800",
    green:  "text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/30 border-green-200 dark:border-green-800",
    blue:   "text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 border-blue-200 dark:border-blue-800",
    orange: "text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30 border-orange-200 dark:border-orange-800",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${styles[color]}`}
    >
      {label}
    </button>
  );
}

// ─── Component ────────────────────────────────────────────────────────────────
export const UsuariosBackoffice = () => {
  const [searchTerm, setSearchTerm]     = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [searchFilter, setSearchFilter] = useState<"nombre" | "email">("nombre");

  const [currentPage, setCurrentPage] = useState(1);
  const [users, setUsers]             = useState<User[]>([]);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState<string>("");

  const currentUserEmail = getCurrentUserEmail();

  const [pendingAction, setPendingAction] = useState<{
    user: User;
    type: "block" | "unblock" | "promote" | "demote";
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast]               = useState<Toast | null>(null);

  const showToast = useCallback((message: string, type: ToastType) => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchUsers = async () => {
      setLoading(true);
      setError("");
      try {
        const data = await getUsers();
        if (mounted) setUsers(data);
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Error al cargar usuarios");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchUsers();
    return () => { mounted = false; };
  }, []);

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

  const confirmAction = async () => {
    if (!pendingAction) return;
    setActionLoading(true);
    const { user, type } = pendingAction;
    const labels: Record<typeof type, { ok: string; err: string }> = {
      block:   { ok: `"${user.nombre}" fue bloqueado.`,          err: `No se pudo bloquear a "${user.nombre}".` },
      unblock: { ok: `"${user.nombre}" fue desbloqueado.`,        err: `No se pudo desbloquear a "${user.nombre}".` },
      promote: { ok: `"${user.nombre}" ahora es Administrador.`,  err: `No se pudo promover a "${user.nombre}".` },
      demote:  { ok: `"${user.nombre}" volvió a ser usuario.`,    err: `No se pudo quitar permisos a "${user.nombre}".` },
    };
    try {
      let updatedUser: User;
      if (type === "block")        updatedUser = await blockUser(user.id);
      else if (type === "unblock") updatedUser = await unblockUser(user.id);
      else if (type === "promote") updatedUser = await promoteUser(user.id);
      else                         updatedUser = await demoteUser(user.id);

      if (updatedUser.email) {
        setUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u));
      } else {
        const fresh = await getUsers();
        setUsers(fresh);
      }
      showToast(labels[type].ok, "success");
    } catch (err) {
      const msg = err instanceof Error ? err.message : labels[type].err;
      showToast(msg, "error");
    } finally {
      setActionLoading(false);
      setPendingAction(null);
    }
  };

  const isSelf = (row: User) => currentUserEmail === row.email || currentUserEmail === row.nombre;

  const ACTION_MODAL_COLORS: Record<"block" | "unblock" | "promote" | "demote", { icon: string; bg: string; btn: string }> = {
    block:   { icon: "text-red-600",    bg: "bg-red-100 dark:bg-red-950/40",    btn: "bg-red-600 hover:bg-red-700" },
    unblock: { icon: "text-green-600",  bg: "bg-green-100 dark:bg-green-950/40",  btn: "bg-green-600 hover:bg-green-700" },
    promote: { icon: "text-blue-600",   bg: "bg-blue-100 dark:bg-blue-950/40",   btn: "bg-blue-600 hover:bg-blue-700" },
    demote:  { icon: "text-orange-600", bg: "bg-orange-100 dark:bg-orange-950/40", btn: "bg-orange-600 hover:bg-orange-700" },
  };

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">

        {/* ── Page title ───────────────────────────────────────── */}
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-black text-stone-900 dark:text-stone-100 tracking-tight">Usuarios</h1>
            <p className="text-sm text-stone-500 dark:text-stone-400 mt-0.5 font-medium">Gestión de accesos y roles</p>
          </div>
          {!loading && (
            <span className="px-3 py-1.5 bg-stone-100 dark:bg-stone-800 rounded-lg text-xs font-bold text-stone-600 dark:text-stone-300 tabular-nums">
              {filtered.length.toLocaleString("es-AR")} usuarios
            </span>
          )}
        </div>

        {/* ── Toolbar ──────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
          <div className="relative">
            <select
              value={searchFilter}
              onChange={e => setSearchFilter(e.target.value as "nombre" | "email")}
              className="h-9 pl-3 pr-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 text-sm text-stone-700 dark:text-stone-300 font-medium shadow-sm cursor-pointer appearance-none focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-shadow"
            >
              <option value="nombre">Nombre</option>
              <option value="email">Email</option>
            </select>
            <svg className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-400" viewBox="0 0 16 16" fill="none">
              <path d="M4.5 6.5L8 10L11.5 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>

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
              className="h-9 w-full pl-9 pr-8 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-gray-900 text-sm text-stone-800 dark:text-stone-200 shadow-sm placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-shadow"
            />
            {(searchTerm || appliedSearch) && (
              <button onClick={resetSearch} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path d="M18 6 6 18M6 6l12 12"/>
                </svg>
              </button>
            )}
          </div>

          <button
            onClick={handleSearch}
            className="h-9 px-5 rounded-lg bg-orange-700 text-white text-sm font-bold hover:bg-orange-800 active:scale-95 transition-all shadow-sm"
          >
            Buscar
          </button>
        </div>

        {/* ── Table ────────────────────────────────────────────── */}
        {loading ? (
          <TableSkeleton cols={6} rows={ROWS_PER_PAGE} />
        ) : error ? (
          <div className="bg-red-50 dark:bg-red-950/30 rounded-xl border border-red-200 dark:border-red-800 p-6 text-center text-red-600 dark:text-red-400 text-sm font-medium">
            {error}
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-stone-200 dark:border-stone-700 shadow-sm overflow-hidden overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900/60">
                  {["Correo electrónico", "Nombre", "Rol", "Fecha de registro", "Estado", "Acciones"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
                {paginated.length === 0
                  ? <EmptyTableState colSpan={6} />
                  : paginated.map((row, i) => (
                  <tr
                    key={row.id}
                    className="table-row-enter group hover:bg-amber-50/60 dark:hover:bg-gray-800 transition-colors"
                    style={{ animationDelay: `${i * 28}ms` }}
                  >
                    <td className="px-4 py-3.5 text-stone-500 dark:text-stone-400 font-mono text-xs">{row.email}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <Avatar nombre={row.nombre || row.email} />
                        <span className="text-stone-800 dark:text-stone-200 font-semibold">{row.nombre || "Sin nombre"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5"><RoleBadge esAdmin={row.esAdmin} /></td>
                    <td className="px-4 py-3.5 text-stone-500 dark:text-stone-400 tabular-nums text-xs">{row.fecha}</td>
                    <td className="px-4 py-3.5"><StatusBadge estado={row.estado} /></td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-1.5">
                        {row.estado === "Activo" ? (
                          <ActionBtn label="Bloquear" color="red" disabled={isSelf(row)} onClick={() => setPendingAction({ user: row, type: "block" })} />
                        ) : (
                          <ActionBtn label="Desbloquear" color="green" disabled={isSelf(row)} onClick={() => setPendingAction({ user: row, type: "unblock" })} />
                        )}
                        {row.esAdmin ? (
                          <ActionBtn label="Quitar Admin" color="orange" onClick={() => setPendingAction({ user: row, type: "demote" })} />
                        ) : (
                          <ActionBtn label="Hacer Admin" color="blue" onClick={() => setPendingAction({ user: row, type: "promote" })} />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────── */}
        {!loading && !error && (
          <div className="flex items-center justify-between mt-4 px-1">
            <span className="text-xs text-stone-400 dark:text-stone-500 font-medium">
              Página <span className="text-stone-600 dark:text-stone-300 font-bold">{currentPage}</span> de {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8L10 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
              {pages.map((page, idx) => (
                <button
                  key={idx}
                  onClick={() => typeof page === "number" && setCurrentPage(page)}
                  disabled={page === "..."}
                  className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium transition-all ${
                    currentPage === page
                      ? "bg-orange-700 text-white font-bold shadow-sm scale-105"
                      : page === "..."
                        ? "text-stone-400 cursor-default"
                        : "text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 border border-stone-200 dark:border-stone-700"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-stone-200 dark:border-stone-700 text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none"><path d="M6 4L10 8L6 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Confirm modal ────────────────────────────────────────── */}
      {pendingAction && (() => {
        const colors = ACTION_MODAL_COLORS[pendingAction.type];
        const titles = {
          block:   "¿Bloquear usuario?",
          unblock: "¿Desbloquear usuario?",
          promote: "¿Hacer Administrador?",
          demote:  "¿Quitar permisos de Admin?",
        };
        const bodies = {
          block:   `"${pendingAction.user.nombre}" perderá acceso a la plataforma.`,
          unblock: `"${pendingAction.user.nombre}" recuperará acceso a la plataforma.`,
          promote: `"${pendingAction.user.nombre}" tendrá acceso total al Backoffice.`,
          demote:  `"${pendingAction.user.nombre}" volverá a ser un usuario normal.`,
        };
        return (
          <div className="fixed inset-0 z-50 overlay-enter flex items-center justify-center px-4" style={{ background: "rgba(0,0,0,0.45)", backdropFilter: "blur(4px)" }}>
            <div className="modal-enter bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-stone-200 dark:border-stone-700">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-4 ${colors.bg}`}>
                <svg className={`w-5 h-5 ${colors.icon}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  {pendingAction.type === "block"   && <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />}
                  {pendingAction.type === "unblock" && <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />}
                  {pendingAction.type === "promote" && <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />}
                  {pendingAction.type === "demote"  && <path strokeLinecap="round" strokeLinejoin="round" d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />}
                </svg>
              </div>
              <h2 className="text-stone-900 dark:text-stone-100 text-lg font-black mb-1 tracking-tight">{titles[pendingAction.type]}</h2>
              <p className="text-stone-500 dark:text-stone-400 text-sm mb-5 leading-relaxed">{bodies[pendingAction.type]}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPendingAction(null)}
                  disabled={actionLoading}
                  className="flex-1 h-10 rounded-xl border border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300 text-sm font-semibold hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmAction}
                  disabled={actionLoading}
                  className={`flex-1 h-10 rounded-xl text-white text-sm font-bold transition-all active:scale-95 disabled:opacity-50 ${colors.btn}`}
                >
                  {actionLoading ? (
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
        );
      })()}

      {/* ── Toast ────────────────────────────────────────────────── */}
      {toast && (
        <ToastNotification key={toast.id} toast={toast} onDismiss={() => setToast(null)} />
      )}
    </div>
  );
};
