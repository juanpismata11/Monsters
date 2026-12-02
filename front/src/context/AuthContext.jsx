import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { api, getToken, setUnauthorizedHandler, TOKEN_KEY } from "../api/client"

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // mientras se valida el token guardado no se decide si mostrar el login o la app
  const [ready, setReady] = useState(() => !getToken())
  const [expired, setExpired] = useState(false)

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  // si el backend responde 401 (token vencido o invalido) se cierra la sesion
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      setExpired(true)
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession])

  // al abrir la app: si hay token guardado, se valida con GET /users/me
  useEffect(() => {
    if (!getToken()) return

    api("/users/me")
      .then((body) => setUser(body.data))
      .catch(() => clearSession())
      .finally(() => setReady(true))
  }, [clearSession])

  const login = useCallback(async (email, password) => {
    const body = await api("/users/login", { method: "POST", body: { email, password } })

    localStorage.setItem(TOKEN_KEY, body.data.token)
    setUser(body.data.user)
    setExpired(false)

    return body.data.user
  }, [])

  const register = useCallback(async (name, email, password) => {
    const body = await api("/users/register", { method: "POST", body: { name, email, password } })
    return body.data
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setExpired(false)
  }, [clearSession])

  const value = useMemo(
    () => ({ user, ready, expired, login, register, logout }),
    [user, ready, expired, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth debe usarse dentro de <AuthProvider>")
  return context
}
