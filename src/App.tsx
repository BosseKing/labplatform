
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import { buildThemeColors } from "@/lib/utils";
import NotFound from "@/pages/NotFound";

export default function App() {
  const { dark } = useTheme();
  const { user } = useAuth();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: dark ? "#080810" : "#f4f4f8",
        fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
          <Route path="/dashboard" element={user ? <Dashboard user={user} C={buildThemeColors(dark)} dark={dark} /> : <Navigate to="/login" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </div>
  );
}
