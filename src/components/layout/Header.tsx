import { NavLink } from "react-router-dom";
import bazaarLogo from "@/assets/images/bazaar-logo-2.png";

const NAV_ITEMS = [
  { label: "Usuarios", path: "/users" },
  { label: "Productos", path: "/products" },
  { label: "Órdenes", path: "/orders" },
  { label: "Métricas", path: "/metrics" },
];

interface HeaderProps {
  showNav?: boolean;
}

export const Header = ({ showNav = false }: HeaderProps): JSX.Element => {
  return (
    <div className="h-[99px] relative self-stretch w-full flex-shrink-0">
      <header className="flex w-full h-full items-center justify-end px-8 absolute top-0 left-0 bg-orange-700 border-b border-[#d9d9d9]">
        {showNav && (
          <nav className="inline-flex items-center gap-2">
            {NAV_ITEMS.map(({ label, path }) => (
              <NavLink
                key={path}
                to={path}
                className={({ isActive }) =>
                  `px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-amber-500 text-white"
                      : "text-white hover:bg-orange-600"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <img
        className="absolute top-2.5 left-[18px] w-[68px] h-20 object-contain"
        alt="Bazaar logo"
        src={bazaarLogo}
      />

      <div className="absolute top-7 left-[11%] font-extrabold text-white text-4xl leading-normal">
        BACKOFFICE
      </div>
    </div>
  );
};
