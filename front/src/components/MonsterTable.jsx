import { THREAT_COLORS } from "./threatColors"

// resultados del filtro; al hacer clic en una fila el mapa vuela al monstruo
export default function MonsterTable({ monsters, loading, selectedId, onSelect }) {
  return (
    <section className="monster-table">
      <header>
        <span>Resultados</span>
        <span>{loading ? "Buscando…" : `${monsters.length} monstruo(s)`}</span>
      </header>

      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Especie</th>
              <th>Amenaza</th>
            </tr>
          </thead>
          <tbody>
            {monsters.length === 0 && !loading && (
              <tr>
                <td colSpan={3} className="empty">Sin coincidencias</td>
              </tr>
            )}

            {monsters.map(({ geometry, properties }) => {
              const [lng, lat] = geometry.coordinates

              return (
                <tr
                  key={properties.id}
                  className={properties.id === selectedId ? "selected" : ""}
                  onClick={() => onSelect(properties.id)}
                  title={`Ver en el mapa (${lat.toFixed(5)}, ${lng.toFixed(5)})`}
                >
                  <td>{properties.name}</td>
                  <td>{properties.especie}</td>
                  <td>
                    <span className="threat-dot" style={{ background: THREAT_COLORS[properties.nivelAmenaza] }} />
                    {properties.nivelAmenaza}/5
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
