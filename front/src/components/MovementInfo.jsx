import { PATRON_LABEL, formatDuration, formatKm } from "../movement/patterns"

// estado del movimiento de un monstruo: patron, destino, progreso y tiempo restante
// "live" es el estado calculado en el navegador cada segundo (movement/geo.js)
export default function MovementInfo({ movimiento, live, compact = false }) {
  if (!movimiento || movimiento.patron === "estatico") {
    return compact ? <span className="mov-tag mov-static">Estático</span> : null
  }

  const label = PATRON_LABEL[movimiento.patron] || movimiento.patron
  const percent = Math.round((live?.progreso ?? 0) * 100)
  const arrived = live?.llego || movimiento.llego

  if (compact) {
    return (
      <span className="mov-compact">
        <span className={`mov-tag mov-${movimiento.patron}`}>{label}</span>
        <span className="mov-progress-text">
          {arrived ? "Llegó" : movimiento.ciclico ? `vuelta ${(live?.vueltas ?? 0) + 1}` : `${percent}%`}
        </span>
      </span>
    )
  }

  return (
    <div className="mov-info">
      <div className="mov-head">
        <span className={`mov-tag mov-${movimiento.patron}`}>{label}</span>
        <span className="mov-speed">{movimiento.velocidad} km/h</span>
      </div>
      <p className="mov-dest">
        {arrived ? "✔ Llegó: " : "→ "}
        {movimiento.destino}
      </p>
      <div className="mov-bar" aria-label={`Progreso ${percent}%`}>
        <i style={{ width: `${arrived ? 100 : percent}%` }} />
      </div>
      <p className="mov-stats">
        {live ? `${formatKm(live.distance)} / ${formatKm(live.total)}` : formatKm(movimiento.distanciaTotal || 0)}
        {!arrived && live && (
          <>
            {" · "}
            {movimiento.ciclico ? `vuelta ${live.vueltas + 1} · cierra en ` : "llega en "}
            {formatDuration(live.restanteMs)}
          </>
        )}
        {movimiento.viaCalles === false && " · ruta en línea recta"}
      </p>
    </div>
  )
}
