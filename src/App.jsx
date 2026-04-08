import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LoginBackoffice } from "@/pages/auth/LoginBackoffice";
import { UsuariosBackoffice } from "@/pages/users/UsuariosBackoffice";
import { ProductosBackoffice } from "@/pages/products/ProductosBackoffice";
import { DetalleProducto } from "@/pages/products/DetalleProducto";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginBackoffice />} />
        <Route path="/users" element={<UsuariosBackoffice />} />
        <Route path="/products" element={<ProductosBackoffice />} />
        <Route path="/products/:id" element={<DetalleProducto />} />
        {/* Placeholder routes — se completan a medida que llegan las vistas */}
        <Route path="/orders" element={<Navigate to="/users" replace />} />
        <Route path="/metrics" element={<Navigate to="/users" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
