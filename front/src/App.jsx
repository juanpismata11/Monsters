import { useState } from "react"
import Login from "./pages/Login"
import Register from "./pages/Register"
import MapPage from "./pages/MapPage"
import "./App.css"

export default function App() {
  const [page, setPage] = useState("login")

  if (page === "register") {
    return <Register onRegister={() => setPage("login")} goToLogin={() => setPage("login")} />
  }

  if (page === "map") {
    return <MapPage onLogout={() => setPage("login")} />
  }

  return <Login onLogin={() => setPage("map")} goToRegister={() => setPage("register")} />
}
