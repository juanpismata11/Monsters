import { useMemo } from "react"
import HudPanel from "./HudPanel"
import { THREAT_LEVELS, threatColor } from "./threat"

// resumen de los resultados: total, amenaza promedio, barras por nivel y radar
export default function StatsPanel({ monsters, zonas }) {
  const stats = useMemo(() => {
    const byLevel = Object.fromEntries(THREAT_LEVELS.map((level) => [level, 0]))
    let sum = 0

    monsters.forEach(({ properties }) => {
      byLevel[properties.nivelAmenaza] += 1
      sum += properties.nivelAmenaza
    })

    const max = Math.max(1, ...Object.values(byLevel))
    const average = monsters.length ? sum / monsters.length : 0

    return { byLevel, max, average }
  }, [monsters])

  // posiciones de los monstruos normalizadas dentro del radar
  const blips = useMemo(() => {
    if (monsters.length === 0) return []
    const lngs = monsters.map((f) => f.geometry.coordinates[0])
    const lats = monsters.map((f) => f.geometry.coordinates[1])
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const span = Math.max(maxLng - minLng, maxLat - minLat) || 1
    const cx = (minLng + maxLng) / 2
    const cy = (minLat + maxLat) / 2

    return monsters.map(({ properties, geometry }) => ({
      id: properties.id,
      left: 50 + ((geometry.coordinates[0] - cx) / span) * 70,
      top: 50 - ((geometry.coordinates[1] - cy) / span) * 70,
      color: threatColor(properties.nivelAmenaza),
    }))
  }, [monsters])

  return (
    <HudPanel title="Telemetría" code="TLM-02" className="stats-panel">
      <div className="stat-row">
        <div className="stat">
          <span className="stat-value">{monsters.length}</span>
          <span className="stat-label">Objetivos</span>
        </div>
        <div className="stat">
          <span className="stat-value">{stats.average.toFixed(2)}</span>
          <span className="stat-label">Amenaza media</span>
        </div>
        <div className="stat">
          <span className="stat-value">{zonas.length}</span>
          <span className="stat-label">Zonas</span>
        </div>
      </div>

      <div className="stats-visual">
        <div className="radar radar-sm">
          {blips.map((blip) => (
            <i key={blip.id} className="blip" style={{ left: `${blip.left}%`, top: `${blip.top}%`, background: blip.color }} />
          ))}
        </div>

        <div className="threat-bars" aria-label="Monstruos por nivel de amenaza">
          {THREAT_LEVELS.map((level) => (
            <div key={level} className="threat-bar" title={`Nivel ${level}: ${stats.byLevel[level]}`}>
              <span className="threat-bar-count">{stats.byLevel[level]}</span>
              <span className="threat-bar-track">
                <span
                  className="threat-bar-fill"
                  style={{ height: `${(stats.byLevel[level] / stats.max) * 100}%`, background: threatColor(level) }}
                />
              </span>
              <span className="threat-bar-label">N{level}</span>
            </div>
          ))}
        </div>
      </div>
    </HudPanel>
  )
}
