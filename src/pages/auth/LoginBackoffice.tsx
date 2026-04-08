import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { loginAdmin, saveToken } from "@/services/authService";

export const LoginBackoffice = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Completá todos los campos");
      return;
    }

    setLoading(true);
    try {
      const { token } = await loginAdmin({ email, password });
      saveToken(token);
      navigate("/users");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <Header />

      <div className="flex-1 bg-amber-100 flex items-center justify-center">
        <div className="w-full max-w-[680px] flex flex-col items-center px-5 -translate-y-[49px]">
          <h1 className="font-extrabold text-black text-5xl mb-10 text-center">
            Backoffice - Ingreso
          </h1>

          <form
            onSubmit={handleSubmit}
            className="w-full flex flex-col bg-amber-100 rounded-[10px] border border-[#ffffffbf] shadow-HTML-to-figma-drop-shadow0 px-12 pt-8 pb-10"
          >
            <label
              htmlFor="email"
              className="text-stone-900 text-sm font-semibold mb-2.5"
            >
              Email de administrador
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-[45px] bg-[#f9f9f9] rounded-md border border-solid border-stone-200 px-3 text-stone-900 text-base mb-3.5"
              autoComplete="email"
              disabled={loading}
            />

            <label
              htmlFor="password"
              className="text-stone-900 text-sm font-semibold mb-2.5"
            >
              Contraseña
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-[45px] bg-[#f9f9f9] rounded-md border border-solid border-stone-200 px-3 text-stone-900 text-base"
              autoComplete="current-password"
              disabled={loading}
            />

            {error && (
              <p className="mt-3 text-red-600 text-sm text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 mt-9 flex justify-center items-center bg-orange-700 rounded-md cursor-pointer hover:bg-orange-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed text-white text-lg font-bold"
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
