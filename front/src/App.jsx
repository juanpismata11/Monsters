import { Navigate, Route, Routes } from "react-router-dom"
import ProtectedRoute from "./components/ProtectedRoute"
import AppLayout from "./components/AppLayout"
import AuthPage from "./pages/AuthPage"
import MapPage from "./pages/MapPage"
import AdminPage from "./pages/AdminPage"

// vistas:
//  /login y /registro -> inicio de sesion / registro (publicas)
//  /mapa              -> mapa + tabla de ubicaciones + zonas
//  /admin             -> CRUD de categorias, cazadores y avistamientos
export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<AuthPage key="login" mode="login" />} />
      <Route path="/registro" element={<AuthPage key="register" mode="register" />} />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/mapa" element={<MapPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/mapa" replace />} />
    </Routes>
  )
}
