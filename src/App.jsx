import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LoginBackoffice } from "@/pages/auth/LoginBackoffice";
import { UsuariosBackoffice } from "@/pages/users/UsuariosBackoffice";
import { ProductosBackoffice } from "@/pages/products/ProductosBackoffice";
import { DetalleProducto } from "@/pages/products/DetalleProducto";
import { OrdenesBackoffice } from "@/pages/orders/OrdenesBackoffice";
import { DetalleOrden } from "@/pages/orders/DetalleOrden";
import { Metricas } from "@/pages/metrics/Metricas";
import { MetricasServicios } from "@/pages/metrics/MetricasServicios";
import { isAuthenticated } from "@/services/authService";

function PrivateRoute({ children }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginBackoffice />} />
        <Route path="/users"        element={<PrivateRoute><UsuariosBackoffice /></PrivateRoute>} />
        <Route path="/products"     element={<PrivateRoute><ProductosBackoffice /></PrivateRoute>} />
        <Route path="/products/:id" element={<PrivateRoute><DetalleProducto /></PrivateRoute>} />
        <Route path="/orders"       element={<PrivateRoute><OrdenesBackoffice /></PrivateRoute>} />
        <Route path="/orders/:id"   element={<PrivateRoute><DetalleOrden /></PrivateRoute>} />
        <Route path="/metrics"      element={<PrivateRoute><Metricas /></PrivateRoute>} />
        <Route path="/services"     element={<PrivateRoute><MetricasServicios /></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
