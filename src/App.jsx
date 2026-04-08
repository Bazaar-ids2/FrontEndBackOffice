import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { LoginBackoffice } from "@/pages/auth/LoginBackoffice";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginBackoffice />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
