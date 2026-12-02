import ConfirmButton from "./ConfirmButton"
import { threatColor } from "./threat"

// lista de zonas guardadas: ver en el mapa, filtrar monstruos, editar y eliminar
export default function ZonePanel({ zonas, activeZoneId, onFocus, onFilter, onEdit, onDelete }) {
  return (
    <div className="zone-panel">
      <div className="zone-help">
        <p>
          <strong>Trazar una zona:</strong> usa los botones de <em>polígono</em> o <em>rectángulo</em> en la barra
          izquierda del mapa. Marca cada vértice y cierra la figura en el primero; después le pones un nombre.
        </p>
      </div>

      {zonas.length === 0 && <p className="empty">No hay zonas registradas.</p>}

      <ul className="zone-list">
        {zonas.map((zona) => (
          <li key={zona.id} className={zona.id === activeZoneId ? "active" : ""} style={{ "--zc": threatColor(zona.nivelRiesgo) }}>
            <div className="zone-info">
              <strong>{zona.name}</strong>
              <span>
                Riesgo {zona.nivelRiesgo}/5 · {zona.totalMonstruos} monstruo(s) · {zona.geometry.coordinates[0].length - 1} vértices
              </span>
              {zona.descripcion && <p>{zona.descripcion}</p>}
            </div>
            <div className="zone-actions">
              <button type="button" className="btn btn-ghost" onClick={() => onFocus(zona.id)}>
                Ver
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onFilter(zona.id)}>
                {zona.id === activeZoneId ? "Quitar filtro" : "Filtrar"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => onEdit(zona)}>
                Editar
              </button>
              <ConfirmButton onConfirm={() => onDelete(zona)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
