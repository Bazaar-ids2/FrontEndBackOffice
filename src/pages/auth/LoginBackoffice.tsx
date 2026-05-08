import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { loginAdmin, saveToken } from "@/services/authService";
import bazaarLogo from "@/assets/bazaar_logo.png";
import { DevTag } from "@/components/DevTag";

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
      className="min-h-screen flex"
      style={{ background: "#fef3c7" }}
    >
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
          <DevTag label="Maquetado" className="mb-4" />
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
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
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

        <div className="w-full max-w-[380px]">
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
