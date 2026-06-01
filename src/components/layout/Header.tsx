import { NavLink, useNavigate } from "react-router-dom";
import { clearToken } from "@/services/authService";
import bazaarLogo from "@/assets/bazaar_logo.png";
import useTheme from "@/hooks/useTheme";

/* ─── Nav items ──────────────────────────────────────────────────────────── */
const NAV_ITEMS = [
  { label: "Usuarios",  path: "/users"    },
  { label: "Productos", path: "/products" },
  { label: "Órdenes",   path: "/orders"   },
  { label: "Métricas",  path: "/metrics"  },
  { label: "Servicios", path: "/services" },
];

interface HeaderProps {
  showNav?: boolean;
}

export const Header = ({ showNav = false }: HeaderProps) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    clearToken();
    navigate("/login");
  };

  const { theme, toggle } = useTheme();

  return (
    <header
      className="flex w-full items-center justify-between sticky top-0 z-50"
      style={{
        height: "64px",
        background: "#c2410c",
        borderBottom: "1px solid rgba(0,0,0,0.12)",
        paddingLeft: "20px",
        paddingRight: "20px",
      }}
    >
      {/* ── Brand ────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <div
          className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0"
          style={{ background: "#f2990b" }}
        >
          <img src={bazaarLogo} alt="Bazaar" className="w-7 h-7 object-contain" />
        </div>
        <div className="flex flex-col leading-none">
          <span className="text-white font-extrabold text-base tracking-tight">BACKOFFICE</span>
          <span className="text-orange-200 text-[11px] font-medium tracking-wide">bazaar</span>
        </div>
      </div>

      {/* ── Nav ──────────────────────────────────────────────────── */}
      {showNav && (
        <nav className="hidden md:flex items-center gap-0.5">
          {NAV_ITEMS.map(({ label, path }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                [
                  "px-4 py-1.5 rounded-md text-sm font-semibold transition-colors select-none",
                  isActive
                    ? "bg-amber-500 text-orange-900"
                    : "text-white hover:bg-orange-700",
                ].join(" ")
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      )}

      {/* ── Right actions ─────────────────────────────────────────── */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {/* Theme toggle: Sun/Moon icons */}
        <button
          onClick={() => toggle()}
          title={theme === "dark" ? "Cambiar a claro" : "Cambiar a oscuro"}
          className="flex items-center justify-center w-9 h-9 rounded-md text-white hover:bg-white/20 transition-colors"
          style={{ background: "transparent" }}
          aria-pressed={theme === "dark"}
        >
          {theme === "dark" ? (
            /* Sun icon for switching to light */
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="5" />
              <line x1="12" y1="1" x2="12" y2="3" />
              <line x1="12" y1="21" x2="12" y2="23" />
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
              <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
              <line x1="1" y1="12" x2="3" y2="12" />
              <line x1="21" y1="12" x2="23" y2="12" />
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
              <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
            </svg>
          ) : (
            /* Moon icon for switching to dark */
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          )}
        </button>

        {showNav && (
          <>
            {/* Admin pill */}
            <div className="hidden sm:flex items-center gap-2 bg-orange-700 rounded-lg px-3 py-1.5">
              <div
                className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-orange-900"
                style={{ background: "#f2990b" }}
              >
                A
              </div>
              <span className="text-orange-100 text-xs font-medium">Admin</span>
            </div>

            {/* Logout */}
            <button
              onClick={handleLogout}
              title="Cerrar sesión"
              className="flex items-center gap-1.5 text-orange-200 hover:text-white text-xs font-semibold transition-colors px-2 py-1.5 rounded-md hover:bg-orange-700"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none"
                viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span className="hidden sm:inline">Salir</span>
            </button>
          </>
        )}
      </div>
    </header>
  );
};
