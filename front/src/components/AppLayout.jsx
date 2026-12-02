import { NavLink, Outlet, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import Logo from "./Logo"
import Clock from "./Clock"

// barra superior comun a las vistas internas
export default function AppLayout() {
  const { user, logout } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    toast.success("Sesión cerrada")
    navigate("/login", { replace: true })
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <Logo size={30} />
          <div>
            <strong>CENTINELA</strong>
            <span>Red de vigilancia de monstruos · León, Gto.</span>
          </div>
        </div>

        <nav className="topbar-nav" aria-label="Navegación principal">
          <NavLink to="/mapa">Mapa táctico</NavLink>
          <NavLink to="/admin">Administración</NavLink>
        </nav>

        <Clock />

        <div className="topbar-user">
          <span className="status-dot" title="Conectado" />
          <div>
            <span className="topbar-user-label">Operador</span>
            <strong>{user?.name}</strong>
          </div>
          <button type="button" className="btn btn-ghost" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </header>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}
