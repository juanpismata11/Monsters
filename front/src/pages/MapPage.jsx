import { useCallback, useEffect, useState } from "react"
import Sidebar from "../components/Sidebar"
import MapView from "../components/MapView"

const REFRESH_MS = 5 * 60 * 1000 // 5 minutos
const SEARCH_DELAY_MS = 300 // espera a que el usuario deje de escribir

const EMPTY_FILTERS = { search: "", category: "", nivelAmenaza: "" }

// arma ?search=&category=&nivelAmenaza= solo con los filtros que tienen valor
function toQueryString(filters) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    const text = String(value).trim()
    if (text) params.set(key, text)
  })

  const query = params.toString()
  return query ? `?${query}` : ""
}

export default function MapPage({ onLogout }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [monsters, setMonsters] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [pickedPoint, setPickedPoint] = useState(null) // { lat, lng } del clic en el mapa
  const [reloadKey, setReloadKey] = useState(0)

  // el texto de busqueda se aplica con un pequeno retraso; los selects de inmediato
  useEffect(() => {
    const timer = setTimeout(() => setAppliedFilters(filters), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [filters])

  // el filtrado lo resuelve el backend con parametros de consulta
  useEffect(() => {
    const controller = new AbortController()

    async function loadMonsters() {
      setLoading(true)
      try {
        const res = await fetch(`/api/monsters/geojson${toQueryString(appliedFilters)}`, {
          signal: controller.signal,
        })
        const body = await res.json().catch(() => null)

        if (!res.ok) throw new Error(body?.error?.message || `Error ${res.status}`)

        setMonsters(body.features)
        setError(null)
      } catch (err) {
        if (err.name !== "AbortError") setError(`No se pudieron cargar los monstruos (${err.message})`)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    loadMonsters()
    const timer = setInterval(loadMonsters, REFRESH_MS)

    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [appliedFilters, reloadKey])

  // especies registradas para el filtro de categoria
  useEffect(() => {
    fetch("/api/monsters/categories")
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((body) => setCategories(body.data))
      .catch(() => setCategories([]))
  }, [reloadKey])

  const handleCreated = useCallback((monster) => {
    setPickedPoint(null)
    setSelectedId(monster.id)
    setReloadKey((key) => key + 1)
  }, [])

  return (
    <div className="map-page">
      <Sidebar
        onLogout={onLogout}
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={() => setFilters(EMPTY_FILTERS)}
        categories={categories}
        monsters={monsters}
        loading={loading}
        selectedId={selectedId}
        onSelect={setSelectedId}
        pickedPoint={pickedPoint}
        onPickedPointChange={setPickedPoint}
        onCreated={handleCreated}
      />

      <div className="map-area">
        <div className="map-wrapper">
          <MapView
            monsters={monsters}
            error={error}
            selectedId={selectedId}
            onSelect={setSelectedId}
            pickedPoint={pickedPoint}
            onMapClick={setPickedPoint}
          />
        </div>
      </div>
    </div>
  )
}
