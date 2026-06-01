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
        animation: "slideUpToast 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
      }}
    >
      <style>{`
        @keyframes slideUpToast {
          from { opacity: 0; transform: translateX(-50%) translateY(20px); }
          to   { opacity: 1; transform: translateX(-50%) translateY(0); }
        }
      `}</style>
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
      <button
        onClick={onDismiss}
        className="flex-shrink-0 opacity-70 hover:opacity-100 transition-opacity ml-1"
        aria-label="Cerrar"
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}

const ROWS_PER_PAGE = 12;

function buildPages(current: number, total: number): (number | "...")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 3) return [1, 2, 3, "...", total - 1, total];
  if (current >= total - 2) return [1, 2, "...", total - 2, total - 1, total];
  return [1, "...", current - 1, current, current + 1, "...", total];
}

// ─── Subcomponents ────────────────────────────────────────────────────────────
function StatusBadge({ estado }: { estado: User["estado"] }) {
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
        className="w-1.5 h-1.5 rounded-full flex-shrink-0"
        style={{ background: active ? "#16a34a" : "#dc2626" }}
      />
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
      {esAdmin ? "Admin" : "Usuario"}
    </span>
  );
}

function Avatar({ nombre }: { nombre: string }) {
  const initials = nombre.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const colors = ["#f59e0b","#c2410c","#7c3aed","#0891b2","#059669"];
  const bg = colors[nombre.charCodeAt(0) % colors.length] ?? "#f59e0b";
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
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const currentUserEmail = getCurrentUserEmail();

  const [pendingAction, setPendingAction] = useState<{
    user: User;
    type: "block" | "unblock" | "promote" | "demote";
  } | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);

  const showToast = useCallback((message: string, type: ToastType) => {
    setToast({ id: Date.now(), message, type });
  }, []);

  // Load users from backend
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

  // Filtering & Pagination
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

  // API Actions
  const confirmAction = async () => {
    if (!pendingAction) return;
    setActionLoading(true);
    const { user, type } = pendingAction;
    const labels: Record<typeof type, { ok: string; err: string }> = {
      block:   { ok: `"${user.nombre}" fue bloqueado correctamente.`,        err: `No se pudo bloquear a "${user.nombre}".` },
      unblock: { ok: `"${user.nombre}" fue desbloqueado correctamente.`,     err: `No se pudo desbloquear a "${user.nombre}".` },
      promote: { ok: `"${user.nombre}" ahora es Administrador.`,             err: `No se pudo promover a "${user.nombre}".` },
      demote:  { ok: `"${user.nombre}" ya no tiene permisos de Admin.`,      err: `No se pudo quitar permisos a "${user.nombre}".` },
    };
    try {
      let updatedUser: User;
      if (type === "block")   updatedUser = await blockUser(user.id);
      else if (type === "unblock") updatedUser = await unblockUser(user.id);
      else if (type === "promote") updatedUser = await promoteUser(user.id);
      else                         updatedUser = await demoteUser(user.id);

      // Si el backend devuelve datos útiles los usamos; si no (204), recargamos
      if (updatedUser.email) {
        setUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u));
      } else {
        // El endpoint respondió 204 — refrescamos la lista completa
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

  return (
    <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950">
      <Header showNav />

      <div className="flex-1 px-6 py-6 max-w-[1400px] mx-auto w-full dark:bg-gray-950">
        {/* ── Toolbar ──────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-3 mb-5">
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
        {loading ? (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm p-12 text-center text-stone-500 text-sm">
            Cargando usuarios...
          </div>
        ) : error ? (
          <div className="bg-red-50 rounded-xl border border-red-200 p-6 text-center text-red-600 text-sm font-medium">
            {error}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-stone-200 shadow-sm overflow-hidden overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50">
                  {["Correo electrónico", "Nombre", "Rol", "Fecha de registro", "Estado", "Acciones"].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-stone-500 uppercase tracking-wide whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {paginated.map((row, i) => (
                  <tr key={row.id} className="group hover:bg-amber-50 dark:hover:bg-gray-800 transition-colors">
                    <td className="px-4 py-3 text-stone-600 font-mono text-xs">{row.email}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Avatar nombre={row.nombre || row.email} />
                        <span className="text-stone-800 font-medium">{row.nombre || "Sin nombre"}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3"><RoleBadge esAdmin={row.esAdmin} /></td>
                    <td className="px-4 py-3 text-stone-500 tabular-nums text-xs">{row.fecha}</td>
                    <td className="px-4 py-3">
                      <StatusBadge estado={row.estado} />
                    </td>
                    <td className="px-4 py-3">
                      {/* Dropdown-like simple actions or flex buttons */}
                      <div className="flex items-center gap-2">
                        {row.estado === "Activo" ? (
                          <button
                            onClick={() => setPendingAction({ user: row, type: "block" })}
                            disabled={currentUserEmail === row.email || currentUserEmail === row.nombre}
                            className={`text-xs font-medium ${
                              currentUserEmail === row.email || currentUserEmail === row.nombre
                                ? "text-stone-300 cursor-not-allowed"
                                : "text-red-600 hover:text-red-800 hover:underline"
                            }`}
                            title={currentUserEmail === row.email || currentUserEmail === row.nombre ? "No puedes bloquearte a ti mismo" : ""}
                          >
                            Bloquear
                          </button>
                        ) : (
                          <button
                            onClick={() => setPendingAction({ user: row, type: "unblock" })}
                            disabled={currentUserEmail === row.email || currentUserEmail === row.nombre}
                            className={`text-xs font-medium ${
                              currentUserEmail === row.email || currentUserEmail === row.nombre
                                ? "text-stone-300 cursor-not-allowed"
                                : "text-green-600 hover:text-green-800 hover:underline"
                            }`}
                          >
                            Desbloquear
                          </button>
                        )}
                        <span className="text-stone-300">|</span>
                        {row.esAdmin ? (
                          <button
                            onClick={() => setPendingAction({ user: row, type: "demote" })}
                            className="text-xs font-medium text-orange-600 hover:text-orange-800 hover:underline"
                          >
                            Quitar Admin
                          </button>
                        ) : (
                          <button
                            onClick={() => setPendingAction({ user: row, type: "promote" })}
                            className="text-xs font-medium text-blue-600 hover:text-blue-800 hover:underline"
                          >
                            Hacer Admin
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {paginated.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-12 text-center text-stone-400 text-sm">
                      No se encontraron usuarios
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ───────────────────────────────────────── */}
        {!loading && !error && (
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
        )}
      </div>

      {/* ── Confirm modal ────────────────────────────────────────── */}
      {pendingAction && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-full max-w-sm">
            <h2 className="text-stone-900 text-lg font-bold mb-1">
              {pendingAction.type === "block"   && "¿Bloquear usuario?"}
              {pendingAction.type === "unblock" && "¿Desbloquear usuario?"}
              {pendingAction.type === "promote" && "¿Hacer Administrador?"}
              {pendingAction.type === "demote"  && "¿Quitar permisos de Admin?"}
            </h2>
            <p className="text-stone-500 text-sm mb-5">
              {pendingAction.type === "block"   && `"${pendingAction.user.nombre}" perderá acceso a la plataforma.`}
              {pendingAction.type === "unblock" && `"${pendingAction.user.nombre}" recuperará acceso a la plataforma.`}
              {pendingAction.type === "promote" && `"${pendingAction.user.nombre}" tendrá acceso total al Backoffice.`}
              {pendingAction.type === "demote"  && `"${pendingAction.user.nombre}" volverá a ser un usuario normal.`}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPendingAction(null)}
                disabled={actionLoading}
                className="flex-1 h-10 rounded-xl border border-stone-300 text-stone-700 text-sm font-medium hover:bg-stone-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={confirmAction}
                disabled={actionLoading}
                className={`flex-1 h-10 rounded-xl text-white text-sm font-semibold transition-colors disabled:opacity-50 ${
                  pendingAction.type === "block" || pendingAction.type === "demote"
                    ? "bg-red-600 hover:bg-red-700" 
                    : pendingAction.type === "promote"
                    ? "bg-blue-600 hover:bg-blue-700"
                    : "bg-green-600 hover:bg-green-700"
                }`}
              >
                {actionLoading ? "Confirmando..." : "Sí, confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ── Toast ────────────────────────────────────────────────── */}
      {toast && (
        <ToastNotification
          key={toast.id}
          toast={toast}
          onDismiss={() => setToast(null)}
        />
      )}
    </div>
  );
};
