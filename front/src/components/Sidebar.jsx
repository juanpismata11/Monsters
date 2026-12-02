import MonsterForm from "./MonsterForm"
import MonsterTable from "./MonsterTable"

const THREAT_LEVELS = [1, 2, 3, 4, 5]

export default function Sidebar({
  onLogout,
  filters,
  onFiltersChange,
  onClearFilters,
  categories,
  monsters,
  loading,
  selectedId,
  onSelect,
  pickedPoint,
  onPickedPointChange,
  onCreated,
}) {
  const setFilter = (key) => (e) => onFiltersChange({ ...filters, [key]: e.target.value })
  const hasFilters = Object.values(filters).some((value) => String(value).trim() !== "")

  return (
    <aside className="sidebar">
      <h2>App de Monstruos</h2>

      <div className="sidebar-content">
        <section className="panel">
          <h3>Buscar ubicación</h3>

          <label className="field">
            <span>Nombre</span>
            <input
              type="search"
              placeholder="Ej. godz"
              value={filters.search}
              onChange={setFilter("search")}
            />
          </label>

          <label className="field">
            <span>Categoría (especie)</span>
            <input
              type="search"
              placeholder="Ej. angel"
              value={filters.category}
              onChange={setFilter("category")}
              list="filtro-especies"
            />
            <datalist id="filtro-especies">
              {categories.map((category) => <option key={category} value={category} />)}
            </datalist>
          </label>

          <label className="field">
            <span>Nivel de amenaza</span>
            <select value={filters.nivelAmenaza} onChange={setFilter("nivelAmenaza")}>
              <option value="">Todos</option>
              {THREAT_LEVELS.map((level) => (
                <option key={level} value={level}>{level} / 5</option>
              ))}
            </select>
          </label>

          <MonsterTable monsters={monsters} loading={loading} selectedId={selectedId} onSelect={onSelect} />

          <div className="panel-footer">
            <button type="button" className="secondary" onClick={onClearFilters} disabled={!hasFilters}>
              Limpiar filtros
            </button>
          </div>
        </section>

        <MonsterForm
          categories={categories}
          pickedPoint={pickedPoint}
          onPickedPointChange={onPickedPointChange}
          onCreated={onCreated}
        />
      </div>

      <button className="logout" onClick={onLogout}>Cerrar sesión</button>
    </aside>
  )
}
