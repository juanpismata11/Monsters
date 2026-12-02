import { PATRONES, speedOptions } from "../movement/patterns"

// selects de patron de movimiento y velocidad (formulario de alta y edicion en el popup)
export default function MovementFields({ patron, velocidad, onChange }) {
  const hint = PATRONES.find((p) => p.value === patron)?.hint

  return (
    <div className="movement-fields">
      <div className="row-2">
        <label className="field">
          <span className="field-label">Movimiento</span>
          <select value={patron} onChange={(e) => onChange({ patron: e.target.value, velocidad })}>
            {PATRONES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Velocidad</span>
          <select
            value={velocidad}
            disabled={patron === "estatico"}
            onChange={(e) => onChange({ patron, velocidad: Number(e.target.value) })}
          >
            {speedOptions(velocidad).map((v) => (
              <option key={v.value} value={v.value}>
                {v.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {hint && <p className="field-hint">{hint}</p>}
    </div>
  )
}
