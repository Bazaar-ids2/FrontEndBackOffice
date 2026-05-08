import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginAdmin, saveToken } from "@/services/authService";
import bazaarLogo from "@/assets/bazaar_logo.png";

/* ─── Eye icons ──────────────────────────────────────────────────────────── */
const EyeOpen = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
    className="w-[18px] h-[18px]">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeClosed = () => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"
    className="w-[18px] h-[18px]">
    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
    <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

/* ─── Decorative background icons ─────────────────────────────────────── */
const DecoIcon = ({ icon, top, left, delay }: { icon: string; top: number; left: number; delay: number }) => {
  const style = {
    position: "absolute" as const,
    top: `${top}%`,
    left: `${left}%`,
    opacity: 0.08,
    pointerEvents: "none" as const,
    animation: `float 6s ease-in-out ${delay}s infinite`,
  };

  const iconSVGs: Record<string, React.ReactNode> = {
    cart: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-32 h-32 text-orange-700">
        <path d="M7 4V3a1 1 0 011-1h1a1 1 0 011 1v1h8V3a1 1 0 011-1h1a1 1 0 011 1v1a2 2 0 012 2v2h1a1 1 0 110 2h-.141l-.422 8.034a2 2 0 01-1.992 1.965H5.559a2 2 0 01-1.992-1.965L3.145 9H2a1 1 0 110-2h1V6a2 2 0 012-2zm2 9a1 1 0 102 0v-2a1 1 0 10-2 0v2zm4 0a1 1 0 102 0v-2a1 1 0 10-2 0v2z" />
      </svg>
    ),
    box: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-28 h-28 text-orange-700">
        <path d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
      </svg>
    ),
    star: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-24 h-24 text-orange-700">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
    ),
    users: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-36 h-36 text-orange-700">
        <path d="M12 12a4 4 0 100-8 4 4 0 000 8z" />
        <path d="M19 21v-2a6 6 0 00-6-6H11a6 6 0 00-6 6v2a2 2 0 002 2h14a2 2 0 002-2z" />
      </svg>
    ),
  };

  return <div style={style}>{iconSVGs[icon]}</div>;
};

export const LoginBackoffice = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!username || !password) {
      setError("Completá todos los campos");
      return;
    }

    setLoading(true);
    try {
      const { token } = await loginAdmin({ email: username, password });
      saveToken(token);
      navigate("/users");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Usuario o contraseña incorrectos");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex relative"
      style={{ background: "#fef3c7" }}
    >
      <style>{`
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .form-container {
          animation: fadeInUp 0.6s ease-out;
        }
      `}</style>

      {/* Decorative background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <DecoIcon icon="cart" top={10} left={5} delay={0} />
        <DecoIcon icon="box" top={60} left={8} delay={1} />
        <DecoIcon icon="star" top={75} left={85} delay={0.5} />
        <DecoIcon icon="users" top={20} left={80} delay={1.5} />
      </div>

      {/* ── Left panel (decorative) ───────────────────────────────── */}
      <div
        className="hidden lg:flex flex-col justify-between w-[420px] flex-shrink-0 px-12 py-14"
        style={{ background: "#c2410c" }}
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center" style={{ background: "#f2990b" }}>
            <img src={bazaarLogo} alt="Bazaar" className="w-7 h-7 object-contain" />
          </div>
          <span className="text-white font-bold text-lg tracking-tight">bazaar</span>
        </div>

        <div>
          <p className="text-orange-200 text-sm font-medium uppercase tracking-widest mb-4">
            Panel de administración
          </p>
          <h2 className="text-white text-4xl font-bold leading-tight">
            Gestioná tu plataforma desde un solo lugar.
          </h2>
          <p className="text-orange-200 text-base mt-4 leading-relaxed">
            Usuarios, productos, órdenes y métricas — todo centralizado.
          </p>
        </div>

        <p className="text-orange-300 text-xs">
          © {new Date().getFullYear()} Bazaar. Acceso restringido.
        </p>
      </div>

      {/* ── Right panel (form) ────────────────────────────────────── */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12 relative z-10">
        {/* Mobile logo */}
          <div className="flex lg:hidden items-center gap-2 mb-10">
          <div
            className="w-10 h-10 rounded-xl overflow-hidden flex items-center justify-center"
            style={{ background: "#f2990b" }}
          >
            <img src={bazaarLogo} alt="Bazaar" className="w-8 h-8 object-contain" />
          </div>
          <span className="text-orange-800 font-bold text-xl tracking-tight">bazaar</span>
        </div>

        <div className="w-full max-w-[380px] form-container">
          {/* Logo + heading (desktop) */}
          <div className="hidden lg:block mb-8">
            <div
              className="w-14 h-14 rounded-2xl overflow-hidden flex items-center justify-center mb-5"
              style={{ background: "#f2990b" }}
            >
              <img src={bazaarLogo} alt="Bazaar" className="w-11 h-11 object-contain" />
            </div>
            <h1 className="text-2xl font-bold text-stone-900 leading-tight">
              Ingresá al backoffice
            </h1>
            <p className="text-stone-500 text-sm mt-1">
              Solo para administradores autorizados.
            </p>
          </div>

          {/* Mobile heading */}
          <div className="lg:hidden mb-7">
            <h1 className="text-2xl font-bold text-stone-900">Iniciar sesión</h1>
            <p className="text-stone-500 text-sm mt-1">Backoffice · Administración</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
            {/* Username */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-username" className="text-sm font-medium text-stone-700">
                Usuario
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                autoComplete="username"
                disabled={loading}
                className="h-11 w-full rounded-lg px-3.5 text-sm text-stone-900 placeholder-stone-400 transition-all duration-150 disabled:opacity-60"
                style={{
                  background: "#fff",
                  border: `1.5px solid ${username ? "#c2410c" : "#e7e5e4"}`,
                  outline: "none",
                  boxShadow: username ? "0 0 0 3px rgba(194,65,12,0.08)" : "none",
                }}
                onFocus={(e) => {
                  e.currentTarget.style.border = "1.5px solid #c2410c";
                  e.currentTarget.style.boxShadow = "0 0 0 3px rgba(194,65,12,0.08)";
                }}
                onBlur={(e) => {
                  if (!username) {
                    e.currentTarget.style.border = "1.5px solid #e7e5e4";
                    e.currentTarget.style.boxShadow = "none";
                  }
                }}
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-password" className="text-sm font-medium text-stone-700">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  disabled={loading}
                  className="h-11 w-full rounded-lg px-3.5 pr-10 text-sm text-stone-900 placeholder-stone-400 transition-all duration-150 disabled:opacity-60"
                  style={{
                    background: "#fff",
                    border: `1.5px solid ${password ? "#c2410c" : "#e7e5e4"}`,
                    outline: "none",
                    boxShadow: password ? "0 0 0 3px rgba(194,65,12,0.08)" : "none",
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.border = "1.5px solid #c2410c";
                    e.currentTarget.style.boxShadow = "0 0 0 3px rgba(194,65,12,0.08)";
                  }}
                  onBlur={(e) => {
                    if (!password) {
                      e.currentTarget.style.border = "1.5px solid #e7e5e4";
                      e.currentTarget.style.boxShadow = "none";
                    }
                  }}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 transition-colors"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                >
                  {showPassword ? <EyeClosed /> : <EyeOpen />}
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              id="login-submit"
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-lg font-semibold text-sm text-white transition-all duration-150 mt-1 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background: loading ? "#9a3412" : "#c2410c",
              }}
              onMouseEnter={(e) => {
                if (!loading) (e.currentTarget as HTMLButtonElement).style.background = "#9a3412";
              }}
              onMouseLeave={(e) => {
                if (!loading) (e.currentTarget as HTMLButtonElement).style.background = "#c2410c";
              }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin w-4 h-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                  </svg>
                  Ingresando...
                </span>
              ) : (
                "Ingresar"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
