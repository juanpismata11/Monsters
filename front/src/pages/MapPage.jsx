import { useCallback, useEffect, useMemo, useState } from "react"
import { api, toQueryString } from "../api/client"
import { useToast } from "../context/ToastContext"
import HudPanel from "../components/HudPanel"
import MapView from "../components/MapView"
import FilterPanel from "../components/FilterPanel"
import StatsPanel from "../components/StatsPanel"
import MonsterForm from "../components/MonsterForm"
import MonsterTable from "../components/MonsterTable"
import ZonePanel from "../components/ZonePanel"
import ZoneModal from "../components/ZoneModal"
import { withLivePosition } from "../movement/geo"

const POLL_MS = 20000 // la tabla y el mapa se sincronizan con MongoDB cada 20 s
const SEARCH_DELAY_MS = 300 // espera a que el usuario deje de escribir

const MOVE_TICK_MS = 1000 // los monstruos en movimiento avanzan en pantalla cada segundo

const EMPTY_FILTERS = { search: "", category: "", nivelAmenaza: "", zona: "" }

// vista principal: mapa + tabla de ubicaciones + zonas
export default function MapPage() {
  const toast = useToast()

  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const [appliedFilters, setAppliedFilters] = useState(EMPTY_FILTERS)
  const [result, setResult] = useState({ features: [], key: null })
  const [lastUpdate, setLastUpdate] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [clockOffset, setClockOffset] = useState(0) // reloj del servidor - reloj del navegador
  const [now, setNow] = useState(() => Date.now())

  const [categorias, setCategorias] = useState([])
  const [zonas, setZonas] = useState([])

  const [selection, setSelection] = useState(null) // { id, fly }
  const [pickedPoint, setPickedPoint] = useState(null) // { lat, lng } del clic en el mapa
  const [rightTab, setRightTab] = useState("registro")
  const [zoneDraft, setZoneDraft] = useState(null) // { geometry } nueva o { zona } a editar
  const [zoneFocus, setZoneFocus] = useState(null)

  // el texto se aplica con un pequeño retraso
  useEffect(() => {
    const timer = setTimeout(() => setAppliedFilters(filters), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [filters])

  // ubicaciones: el filtrado lo resuelve el backend con parametros de consulta
  useEffect(() => {
    const controller = new AbortController()
    const key = JSON.stringify(appliedFilters)

    async function load() {
      try {
        const body = await api(`/monsters/geojson${toQueryString(appliedFilters)}`, { signal: controller.signal })
        setResult({ features: body.features, key })
        if (body.serverTime) setClockOffset(Date.parse(body.serverTime) - Date.now())
        setLastUpdate(new Date())
      } catch (error) {
        if (error.name !== "AbortError") toast.error(error)
      }
    }

    load()
    const timer = setInterval(load, POLL_MS)

    return () => {
      controller.abort()
      clearInterval(timer)
    }
  }, [appliedFilters, reloadKey, toast])

  // zonas y categorias (las zonas tambien se refrescan para actualizar el conteo de monstruos)
  const loadZonas = useCallback(() => {
    return api("/zonas")
      .then((body) => setZonas(body.data))
      .catch((error) => toast.error(error))
  }, [toast])

  useEffect(() => {
    loadZonas()
  }, [loadZonas, reloadKey])

  useEffect(() => {
    api("/categorias")
      .then((body) => setCategorias(body.data))
      .catch((error) => toast.error(error))
  }, [toast])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  // ---------- ubicaciones ----------

  const handleCreate = useCallback(
    async (payload) => {
      const body = await api("/monsters", { method: "POST", body: payload })
      toast.success(`"${body.data.name}" registrado en el mapa`)
      setPickedPoint(null)
      setSelection({ id: body.data.id, fly: false })
      reload()
    },
    [toast, reload]
  )

  const handleUpdate = useCallback(
    async (id, changes) => {
      const body = await api(`/monsters/${id}`, { method: "PATCH", body: changes })
      toast.success(`"${body.data.name}" actualizado`)
      reload()
    },
    [toast, reload]
  )

  const handleDelete = useCallback(
    async (id, name) => {
      await api(`/monsters/${id}`, { method: "DELETE" })
      toast.success(`"${name}" eliminado`)
      setSelection((current) => (current?.id === id ? null : current))
      reload()
    },
    [toast, reload]
  )

  const handleSelect = useCallback((id, fly) => setSelection({ id, fly }), [])

  // ---------- zonas ----------

  const handleZoneDrawn = useCallback((geometry) => setZoneDraft({ geometry }), [])

  async function handleZoneSave(data) {
    if (zoneDraft.zona) {
      const body = await api(`/zonas/${zoneDraft.zona.id}`, { method: "PATCH", body: data })
      toast.success(`Zona "${body.data.name}" actualizada`)
    } else {
      const body = await api("/zonas", { method: "POST", body: { ...data, geometry: zoneDraft.geometry } })
      toast.success(`Zona "${body.data.name}" guardada`)
      setRightTab("zonas")
    }
    setZoneDraft(null)
    loadZonas()
  }

  async function handleZoneDelete(zona) {
    try {
      await api(`/zonas/${zona.id}`, { method: "DELETE" })
      toast.success(`Zona "${zona.name}" eliminada`)
      if (filters.zona === zona.id) setFilters((f) => ({ ...f, zona: "" }))
      loadZonas()
    } catch (error) {
      toast.error(error)
    }
  }

  function handleZoneFilter(id) {
    setFilters((f) => ({ ...f, zona: f.zona === id ? "" : id }))
  }

  const monsters = result.features

  // posicion "en vivo": se calcula en el navegador con la misma formula que el servidor
  const hasMoving = monsters.some((f) => f.properties.movimiento && f.properties.movimiento.patron !== "estatico")

  useEffect(() => {
    if (!hasMoving) return
    const timer = setInterval(() => setNow(Date.now()), MOVE_TICK_MS)
    return () => clearInterval(timer)
  }, [hasMoving])

  const liveMonsters = useMemo(
    () => monsters.map((feature) => withLivePosition(feature, now + clockOffset)),
    [monsters, now, clockOffset]
  )
  // se esta buscando mientras el resultado mostrado no corresponde a los filtros aplicados
  const loading = result.key !== JSON.stringify(appliedFilters)

  return (
    <div className="map-page">
      <aside className="col-left">
        <FilterPanel
          filters={filters}
          onChange={setFilters}
          onClear={() => setFilters(EMPTY_FILTERS)}
          categorias={categorias}
          zonas={zonas}
          total={monsters.length}
          loading={loading}
        />
        <StatsPanel monsters={monsters} zonas={zonas} />
      </aside>

      <section className="col-map">
        <HudPanel title="Mapa táctico" code="LEÓN · GTO" className="map-panel">
          <MapView
            monsters={liveMonsters}
            resultKey={result.key}
            zonas={zonas}
            categorias={categorias}
            selection={selection}
            onSelect={handleSelect}
            pickedPoint={pickedPoint}
            onMapClick={setPickedPoint}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onZoneDrawn={handleZoneDrawn}
            zoneFocus={zoneFocus}
            activeZoneId={filters.zona}
          />
        </HudPanel>
      </section>

      <aside className="col-right">
        <HudPanel
          className="side-tabs-panel"
          title={
            <span className="tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "registro"}
                className={rightTab === "registro" ? "active" : ""}
                onClick={() => setRightTab("registro")}
              >
                Nuevo registro
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "zonas"}
                className={rightTab === "zonas" ? "active" : ""}
                onClick={() => setRightTab("zonas")}
              >
                Zonas ({zonas.length})
              </button>
            </span>
          }
        >
          {rightTab === "registro" ? (
            <MonsterForm
              categorias={categorias}
              monsters={monsters}
              pickedPoint={pickedPoint}
              onPickedPointChange={setPickedPoint}
              onCreate={handleCreate}
            />
          ) : (
            <ZonePanel
              zonas={zonas}
              activeZoneId={filters.zona}
              onFocus={(id) => setZoneFocus({ id, at: Date.now() })}
              onFilter={handleZoneFilter}
              onEdit={(zona) => setZoneDraft({ zona })}
              onDelete={handleZoneDelete}
            />
          )}
        </HudPanel>
      </aside>

      <section className="col-table">
        <MonsterTable
          monsters={liveMonsters}
          loading={loading}
          selectedId={selection?.id}
          onSelect={handleSelect}
          lastUpdate={lastUpdate}
        />
      </section>

      {zoneDraft && (
        <ZoneModal
          zona={zoneDraft.zona}
          geometry={zoneDraft.geometry}
          onSave={handleZoneSave}
          onClose={() => setZoneDraft(null)}
        />
      )}
    </div>
  )
}
