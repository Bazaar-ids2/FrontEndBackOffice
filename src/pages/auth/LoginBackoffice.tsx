import { useState } from "react";
import { useNavigate } from "react-router-dom";
import bazaarLogo from "@/assets/images/bazaar-logo-2.png";
import { loginAdmin, saveToken } from "@/services/authService";

export const LoginBackoffice = (): JSX.Element => {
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
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al iniciar sesión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen items-start relative bg-white">
      {/* Header */}
      <div className="h-[99px] relative self-stretch w-full">
        <header className="flex w-full items-center p-8 absolute top-0 left-0 bg-orange-700 border-b border-[#d9d9d9]" />

        <img
          className="absolute top-2.5 left-[18px] w-[68px] h-20 object-contain"
          alt="Bazaar logo"
          src={bazaarLogo}
        />

        <div className="absolute top-7 left-[11%] font-extrabold text-white text-4xl leading-normal">
          BACKOFFICE
        </div>
      </div>

      {/* Main */}
      <div className="flex-1 bg-amber-100 relative self-stretch w-full flex items-center justify-center">
        <div className="w-full max-w-[544px] flex flex-col items-center">
          <h1 className="font-extrabold text-black text-4xl mb-10 text-center">
            Backoffice - Ingreso
          </h1>

          <form
            onSubmit={handleSubmit}
            className="w-full flex flex-col bg-amber-100 rounded-[10px] border border-[#ffffffbf] shadow-HTML-to-figma-drop-shadow0 px-9 pt-5 pb-8"
          >
            <label
              htmlFor="email"
              className="text-stone-900 text-[11px] font-semibold mb-2.5"
            >
              Email de administrador
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-[45px] bg-[#f9f9f9] rounded-md border border-solid border-stone-200 px-3 text-stone-900 text-[11px] mb-3.5"
              autoComplete="email"
              disabled={loading}
            />

            <label
              htmlFor="password"
              className="text-stone-900 text-[11px] font-semibold mb-2.5"
            >
              Contraseña
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-[45px] bg-[#f9f9f9] rounded-md border border-solid border-stone-200 px-3 text-stone-900 text-[11px]"
              autoComplete="current-password"
              disabled={loading}
            />

            {error && (
              <p className="mt-3 text-red-600 text-[11px] text-center">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="h-12 mt-9 flex justify-center items-center bg-orange-700 rounded-md cursor-pointer hover:bg-orange-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed text-white text-[15px] font-bold"
            >
              {loading ? "Ingresando..." : "Ingresar"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
