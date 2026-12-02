import HudPanel from "./HudPanel"
import KaijuImage from "./KaijuImage"
import MovementInfo from "./MovementInfo"
import { threatColor } from "./threat"
import { formatCoord, formatDateTime } from "./format"

// tabla de ubicaciones registradas: todos los datos excepto el ID
// (la categoria y el usuario se muestran por nombre gracias al populate del backend)
export default function MonsterTable({ monsters, loading, selectedId, onSelect, lastUpdate }) {
  return (
    <HudPanel
      title="Registro de ubicaciones"
      code="DB-LIVE"
      className="table-panel"
      actions={
        <span className="live-indicator">
          <i /> EN VIVO · {lastUpdate ? lastUpdate.toLocaleTimeString("es-MX") : "--:--:--"}
        </span>
      }
    >
      <div className="table-scroll">
        <table className="hud-table">
          <thead>
            <tr>
              <th>Imagen</th>
              <th>Nombre</th>
              <th>Especie</th>
              <th>Categoría</th>
              <th>Descripción</th>
              <th>Amenaza</th>
              <th>Movimiento</th>
              <th>Latitud</th>
              <th>Longitud</th>
              <th>Registró</th>
              <th>Creado</th>
              <th>Actualizado</th>
            </tr>
          </thead>
          <tbody>
            {monsters.length === 0 && (
              <tr>
                <td colSpan={12} className="empty">
                  {loading ? "Buscando…" : "Sin coincidencias"}
                </td>
              </tr>
            )}

            {monsters.map(({ geometry, properties, live }) => {
              const [lng, lat] = geometry.coordinates
              return (
                <tr
                  key={properties.id}
                  className={properties.id === selectedId ? "selected" : ""}
                  onClick={() => onSelect(properties.id, true)}
                  title="Ver en el mapa"
                >
                  <td className="thumb-cell">
                    <KaijuImage src={properties.imagen} alt={properties.name} className="table-thumb" />
                  </td>
                  <td className="strong">{properties.name}</td>
                  <td>{properties.especie}</td>
                  <td>
                    <span className="chip" style={{ "--chip": properties.categoria?.color || "#2de2e6" }}>
                      {properties.categoria?.name || "—"}
                    </span>
                  </td>
                  <td className="desc" title={properties.descripcion}>
                    {properties.descripcion}
                  </td>
                  <td>
                    <span className="threat-pill" style={{ "--c": threatColor(properties.nivelAmenaza) }}>
                      {properties.nivelAmenaza}/5
                    </span>
                  </td>
                  <td className="nowrap">
                    <MovementInfo movimiento={properties.movimiento} live={live} compact />
                  </td>
                  <td className="mono">{formatCoord(lat)}</td>
                  <td className="mono">{formatCoord(lng)}</td>
                  <td>{properties.createdBy?.name || "—"}</td>
                  <td className="mono nowrap">{formatDateTime(properties.createdAt)}</td>
                  <td className="mono nowrap">{formatDateTime(properties.updatedAt)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </HudPanel>
  )
}
