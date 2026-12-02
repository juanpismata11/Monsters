import { useState } from "react"
import Input from "../components/Input"

export default function Register({ onRegister, goToLogin }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [error, setError] = useState("")

  function handleSubmit(e) {
    e.preventDefault()
    if (!name || !email || !password || !confirm) {
      setError("Llena todos los campos")
      return
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden")
      return
    }
    // TODO: conectar con el backend cuando exista la ruta de registro
    onRegister({ name, email })
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Crear cuenta</h2>
        <Input label="Nombre" value={name} onChange={(e) => setName(e.target.value)} />
        <Input label="Correo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Contraseña" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Input label="Confirmar contraseña" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        {error && <p className="error">{error}</p>}
        <button type="submit">Registrarse</button>
        <p className="switch">
          ¿Ya tienes cuenta?{" "}
          <button type="button" className="link" onClick={goToLogin}>Inicia sesión</button>
        </p>
      </form>
    </div>
  )
}
