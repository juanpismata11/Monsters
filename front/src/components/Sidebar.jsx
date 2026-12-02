export default function Sidebar({ onLogout }) {
  return (
    <aside className="sidebar">
      <h2>App de Monstruos</h2>

      <div className="sidebar-content">
        {/* aqui va el contenido de la seccion */}
      </div>

      <button className="logout" onClick={onLogout}>Cerrar sesión</button>
    </aside>
  )
}
