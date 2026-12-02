import { useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import { useAuth } from "../context/AuthContext"
import { useToast } from "../context/ToastContext"
import Logo from "../components/Logo"
import Field from "../components/Field"
import ErrorList from "../components/ErrorList"

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// vista de acceso: inicio de sesion y registro (mode = "login" | "register")
export default function AuthPage({ mode }) {
  const { user, ready, expired, login, register } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ name: "", email: location.state?.email || "", password: "", confirm: "" })
  const [errors, setErrors] = useState([])
  const [sending, setSending] = useState(false)

  const isLogin = mode === "login"

  if (ready && user) {
    return <Navigate to={location.state?.from || "/mapa"} replace />
  }

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  function validate() {
    const list = []
    if (!isLogin && form.name.trim().length < 2) list.push("El nombre debe contener por lo menos 2 caracteres")
    if (!EMAIL_REGEX.test(form.email.trim())) list.push("Escribe un correo válido")
    if (isLogin && !form.password) list.push("Escribe tu contraseña")
    if (!isLogin && form.password.length < 6) list.push("La contraseña debe contener por lo menos 6 caracteres")
    if (!isLogin && form.password !== form.confirm) list.push("Las contraseñas no coinciden")
    return list
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const list = validate()
    setErrors(list)
    if (list.length) return

    setSending(true)
    try {
      if (isLogin) {
        const logged = await login(form.email.trim(), form.password)
        toast.success(`Bienvenido, ${logged.name}`)
        navigate(location.state?.from || "/mapa", { replace: true })
      } else {
        await register(form.name.trim(), form.email.trim(), form.password)
        toast.success("Cuenta creada. Ahora inicia sesión.")
        navigate("/login", { replace: true, state: { email: form.email.trim() } })
      }
    } catch (error) {
      setErrors(error.messages || [error.message])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-backdrop" aria-hidden="true">
        <div className="radar radar-xl" />
        <span className="auth-readout r1">SECTOR 21.12N · 101.68W</span>
        <span className="auth-readout r2">ENLACE SATELITAL: ESTABLE</span>
        <span className="auth-readout r3">NIVEL GAMMA 28.14</span>
      </div>

      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <span className="corner tl" />
        <span className="corner tr" />
        <span className="corner bl" />
        <span className="corner br" />

        <div className="auth-brand">
          <Logo size={46} />
          <div>
            <h1>CENTINELA</h1>
            <p>Red de vigilancia georreferenciada de monstruos</p>
          </div>
        </div>

        <div className="auth-tabs" role="tablist">
          <Link to="/login" role="tab" aria-selected={isLogin} className={isLogin ? "active" : ""}>
            Acceso
          </Link>
          <Link to="/registro" role="tab" aria-selected={!isLogin} className={!isLogin ? "active" : ""}>
            Registro
          </Link>
        </div>

        {expired && isLogin && <p className="notice">Tu sesión expiró. Vuelve a iniciar sesión.</p>}

        {!isLogin && (
          <Field label="Nombre">
            <input value={form.name} onChange={setField("name")} autoComplete="name" maxLength={80} />
          </Field>
        )}

        <Field label="Correo">
          <input type="email" value={form.email} onChange={setField("email")} autoComplete="email" maxLength={120} />
        </Field>

        <Field label="Contraseña">
          <input
            type="password"
            value={form.password}
            onChange={setField("password")}
            autoComplete={isLogin ? "current-password" : "new-password"}
            maxLength={72}
          />
        </Field>

        {!isLogin && (
          <Field label="Confirmar contraseña">
            <input type="password" value={form.confirm} onChange={setField("confirm")} autoComplete="new-password" maxLength={72} />
          </Field>
        )}

        <ErrorList errors={errors} />

        <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
          {sending ? "Procesando…" : isLogin ? "Iniciar sesión" : "Crear cuenta"}
        </button>

        <p className="auth-switch">
          {isLogin ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
          <Link to={isLogin ? "/registro" : "/login"}>{isLogin ? "Regístrate" : "Inicia sesión"}</Link>
        </p>
      </form>
    </div>
  )
}
