import { Navigate, useLocation } from "react-router-dom"
import { useAuth } from "../context/AuthContext"

// sin sesion no se puede entrar a las vistas internas
export default function ProtectedRoute({ children }) {
  const { user, ready } = useAuth()
  const location = useLocation()

  if (!ready) {
    return (
      <div className="boot-screen">
        <div className="radar radar-lg" />
        <p className="mono">VERIFICANDO CREDENCIALES…</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return children
}
