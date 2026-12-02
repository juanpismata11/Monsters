import HudPanel from "./HudPanel"
import Field from "./Field"
import { THREAT_LABELS, THREAT_LEVELS } from "./threat"

// busqueda y filtros: se mandan al backend como ?search=&category=&nivelAmenaza=&zona=
export default function FilterPanel({ filters, onChange, onClear, categorias, zonas, total, loading }) {
  const setFilter = (key) => (e) => onChange({ ...filters, [key]: e.target.value })
  const hasFilters = Object.values(filters).some((value) => String(value).trim() !== "")

  return (
    <HudPanel title="Búsqueda" code="FLT-01" className="filter-panel">
      <Field label="Nombre">
        <input type="search" placeholder="Ej. godz" value={filters.search} onChange={setFilter("search")} maxLength={80} />
      </Field>

      <Field label="Categoría">
        <select value={filters.category} onChange={setFilter("category")}>
          <option value="">Todas</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Nivel de amenaza">
        <select value={filters.nivelAmenaza} onChange={setFilter("nivelAmenaza")}>
          <option value="">Todos</option>
          {THREAT_LEVELS.map((level) => (
            <option key={level} value={level}>
              {level} · {THREAT_LABELS[level]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Dentro de la zona">
        <select value={filters.zona} onChange={setFilter("zona")}>
          <option value="">Cualquier lugar</option>
          {zonas.map((z) => (
            <option key={z.id} value={z.id}>
              {z.name}
            </option>
          ))}
        </select>
      </Field>

      <div className="filter-footer">
        <span className="mono">{loading ? "BUSCANDO…" : `${total} RESULTADO(S)`}</span>
        <button type="button" className="btn btn-ghost" onClick={onClear} disabled={!hasFilters}>
          Limpiar
        </button>
      </div>
    </HudPanel>
  )
}
