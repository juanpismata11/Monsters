import { useState } from "react"
import Input from "../components/Input"

export default function Login({ onLogin, goToRegister }) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")

  function handleSubmit(e) {
    e.preventDefault()
    if (!email || !password) {
      setError("Llena todos los campos")
      return
    }
    // TODO: conectar con el backend cuando exista la ruta de login
    onLogin({ email })
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Iniciar sesión</h2>
        <Input label="Correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Contraseña" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="error">{error}</p>}
        <button type="submit">Entrar</button>
        <p className="switch">
          ¿No tienes cuenta?{" "}
          <button type="button" className="link" onClick={goToRegister}>Regístrate</button>
        </p>
      </form>
    </div>
  )
}
