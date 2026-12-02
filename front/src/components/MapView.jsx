import { createContext, Fragment, useCallback, useContext, useEffect, useMemo, useRef } from "react"
import { MapContainer, Marker, Polygon, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
// Leaflet-Geoman: complemento para dibujar poligonos sobre el mapa
import "@geoman-io/leaflet-geoman-free"
import "@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css"
import MonsterPopup from "./MonsterPopup"
import { threatColor } from "./threat"
import { formatCoord } from "./format"

const CENTER = [21.13, -101.68] // Leon, Gto. (Leaflet usa [lat, lng])

// ---------- iconos ----------

// marcador tipo "mira de rastreo"; el tamaño crece con el nivel de amenaza
const iconCache = new Map()

// heading: rumbo en grados si el monstruo se mueve (flecha), null si esta quieto.
// Se redondea a 15° para reutilizar los iconos
function reticleIcon(level, selected, heading = null) {
  const rounded = heading === null ? null : (Math.round(heading / 15) * 15) % 360
  const key = `${level}-${selected}-${rounded}`
  if (iconCache.has(key)) return iconCache.get(key)

  const size = 26 + level * 4
  const moving = rounded !== null
  const arrow = moving ? `<i class="heading" style="--h:${rounded}deg"></i>` : ""
  const icon = L.divIcon({
    className: "reticle-icon",
    html: `<div class="reticle${selected ? " is-selected" : ""}${moving ? " is-moving" : ""}" style="--c:${threatColor(level)};width:${size}px;height:${size}px"><i class="r1"></i><i class="r2"></i><i class="cross"></i>${arrow}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  })

  iconCache.set(key, icon)
  return icon
}

const pickedIcon = L.divIcon({
  className: "reticle-icon",
  html: '<div class="picked"><i></i></div>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
})

const destinationIcon = L.divIcon({
  className: "reticle-icon",
  html: '<div class="route-target"><i></i></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

// GeoJSON [lng, lat] -> Leaflet [lat, lng]
const toLatLngs = (ring) => ring.map(([lng, lat]) => [lat, lng])

// ---------- componentes auxiliares dentro del mapa ----------

// clic en el mapa -> coordenadas para el formulario (no mientras se dibuja una zona)
// ademas escribe la posicion del cursor directo en el DOM (sin re-renderizar el mapa)
function ClickHandler({ onMapClick, latRef, lngRef }) {
  const map = useMapEvents({
    click(e) {
      if (map.pm?.globalDrawModeEnabled()) return
      onMapClick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) })
    },
    mousemove(e) {
      if (latRef.current) latRef.current.textContent = `LAT ${formatCoord(e.latlng.lat)}`
      if (lngRef.current) lngRef.current.textContent = `LNG ${formatCoord(e.latlng.lng)}`
    },
  })
  return null
}

// barra de Geoman: solo dibujar poligonos y rectangulos
function GeomanControls({ onZoneDrawn }) {
  const map = useMap()
  const callback = useRef(onZoneDrawn)

  useEffect(() => {
    callback.current = onZoneDrawn
  }, [onZoneDrawn])

  useEffect(() => {
    map.pm.setLang("es")
    map.pm.addControls({
      position: "topleft",
      drawMarker: false,
      drawCircleMarker: false,
      drawPolyline: false,
      drawCircle: false,
      drawText: false,
      drawRectangle: true,
      drawPolygon: true,
      editMode: false,
      dragMode: false,
      cutPolygon: false,
      removalMode: false,
      rotateMode: false,
    })
    map.pm.setGlobalOptions({
      snappable: true,
      templineStyle: { color: "#ffc94a" },
      hintlineStyle: { color: "#ffc94a", dashArray: "5 5" },
      pathOptions: { color: "#ffc94a", fillColor: "#ffc94a", fillOpacity: 0.15, weight: 2 },
    })

    // al terminar el trazo: se toma la geometria GeoJSON ([lng, lat], anillo cerrado)
    // y se quita la capa temporal; la zona se dibuja de nuevo cuando se guarda en MongoDB
    function handleCreate(e) {
      const geometry = e.layer.toGeoJSON().geometry
      map.removeLayer(e.layer)
      callback.current(geometry)
    }

    map.on("pm:create", handleCreate)

    return () => {
      map.off("pm:create", handleCreate)
      map.pm.removeControls()
    }
  }, [map])

  return null
}

// ajusta la vista a los resultados cuando cambia la busqueda (no en cada recarga)
function FitToResults({ monsters, resultKey }) {
  const map = useMap()
  const lastKey = useRef(null)

  useEffect(() => {
    if (resultKey === null || resultKey === lastKey.current) return
    lastKey.current = resultKey
    if (monsters.length === 0) return

    const bounds = L.latLngBounds(monsters.map((f) => [f.geometry.coordinates[1], f.geometry.coordinates[0]]))
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 })
  }, [map, monsters, resultKey])

  return null
}

// centra el mapa y abre el popup del monstruo seleccionado desde la tabla
function FlyToSelected({ monsters, selection, markerRefs }) {
  const map = useMap()

  useEffect(() => {
    if (!selection?.id) return
    const feature = monsters.find((f) => f.properties.id === selection.id)
    if (!feature) return

    const [lng, lat] = feature.geometry.coordinates
    const target = L.latLng(lat, lng)

    if (selection.fly) {
      map.flyTo(target, Math.max(map.getZoom(), 15), { duration: 0.6 })
      map.once("moveend", () => markerRefs.current[selection.id]?.openPopup())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selection])

  return null
}

// vuela a la zona elegida en el panel de zonas
function FocusZone({ zonas, focus }) {
  const map = useMap()

  useEffect(() => {
    if (!focus) return
    const zona = zonas.find((z) => z.id === focus.id)
    if (!zona) return
    map.flyToBounds(L.latLngBounds(toLatLngs(zona.geometry.coordinates[0])), { padding: [60, 60], duration: 0.6 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, focus])

  return null
}

// rutas de los monstruos en movimiento: lo que les falta por recorrer (punteado).
// La del monstruo seleccionado se resalta, con lo ya recorrido y el destino
function MovementRoutes({ monsters, selectedId }) {
  return monsters.map((feature) => {
    const { properties, live } = feature
    if (!live) return null

    const coords = properties.movimiento.ruta.coordinates
    const color = threatColor(properties.nivelAmenaza)
    const selected = properties.id === selectedId
    const cyclic = properties.movimiento.ciclico
    const current = live.coordinates

    const remaining = cyclic ? coords : [current, ...coords.slice(live.index + 1)]
    const traveled = cyclic ? [] : [...coords.slice(0, live.index + 1), current]
    const end = coords[coords.length - 1]

    if (live.llego && !selected) return null

    return (
      <Fragment key={`route-${properties.id}`}>
        {selected && traveled.length > 1 && (
          <Polyline positions={toLatLngs(traveled)} interactive={false} pathOptions={{ color, weight: 2, opacity: 0.3 }} />
        )}
        {!live.llego && (
          <Polyline
            positions={toLatLngs(remaining)}
            interactive={false}
            pathOptions={{ color, weight: selected ? 3 : 2, opacity: selected ? 0.95 : 0.4, dashArray: "6 8" }}
          />
        )}
        {selected && !cyclic && (
          <Marker position={[end[1], end[0]]} icon={destinationIcon} interactive={false} keyboard={false}>
            <Tooltip permanent direction="right" offset={[10, 0]} className="hud-tooltip">
              {properties.movimiento.destino}
            </Tooltip>
          </Marker>
        )}
      </Fragment>
    )
  })
}

function zoneColor(nivelRiesgo) {
  return threatColor(nivelRiesgo)
}

// ---------- marcadores y popups ----------

// datos "en vivo" de cada monstruo (id -> feature), para el contenido de los popups.
// react-leaflet llama popup.update() cada vez que cambian los children del <Popup>, y update()
// recalcula el alto y regresa el scroll hasta arriba. Como el monstruo se mueve cada segundo,
// los children del <Popup> son un elemento fijo que lee la posicion de este contexto.
const LiveFeatures = createContext(new Map())

function LivePopupContent({ id, ...props }) {
  const feature = useContext(LiveFeatures).get(id)
  if (!feature) return null
  return <MonsterPopup feature={feature} {...props} />
}

function MonsterMarker({ feature, selected, onSelect, categorias, onUpdate, onDelete, registerMarker }) {
  const { properties, geometry } = feature
  const { id, nivelAmenaza } = properties
  const [lng, lat] = geometry.coordinates
  const popupRef = useRef(null)

  const onResize = useCallback(() => popupRef.current?.update(), [])
  const eventHandlers = useMemo(() => ({ click: () => onSelect(id, false) }), [onSelect, id])

  // elemento estable: solo cambia si cambian las categorias o los callbacks (casi nunca)
  const content = useMemo(
    () => (
      <LivePopupContent id={id} categorias={categorias} onUpdate={onUpdate} onDelete={onDelete} onResize={onResize} />
    ),
    [id, categorias, onUpdate, onDelete, onResize]
  )

  const heading = feature.live && !feature.live.llego ? feature.live.heading : null

  return (
    <Marker
      ref={(ref) => registerMarker(id, ref)}
      position={[lat, lng]}
      icon={reticleIcon(nivelAmenaza, selected, heading)}
      zIndexOffset={selected ? 1000 : nivelAmenaza * 10}
      eventHandlers={eventHandlers}
    >
      <Popup ref={popupRef} minWidth={270} maxWidth={320} maxHeight={340} className="hud-popup">
        {content}
      </Popup>
    </Marker>
  )
}

// ---------- mapa ----------

export default function MapView({
  monsters,
  resultKey,
  zonas,
  categorias,
  selection,
  onSelect,
  pickedPoint,
  onMapClick,
  onUpdate,
  onDelete,
  onZoneDrawn,
  zoneFocus,
  activeZoneId,
}) {
  const markerRefs = useRef({})
  const registerMarker = useCallback((id, ref) => {
    markerRefs.current[id] = ref
  }, [])
  const liveById = useMemo(() => new Map(monsters.map((f) => [f.properties.id, f])), [monsters])
  const latRef = useRef(null)
  const lngRef = useRef(null)

  return (
    <div className="map-view">
      <MapContainer center={CENTER} zoom={13} className="leaflet-map" zoomControl={false}>
        {/* mapa base de OpenStreetMap; se oscurece y tiñe con CSS (.leaflet-tile-pane) */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <ZoomControlRight />
        <ClickHandler onMapClick={onMapClick} latRef={latRef} lngRef={lngRef} />
        <GeomanControls onZoneDrawn={onZoneDrawn} />
        <FitToResults monsters={monsters} resultKey={resultKey} />
        <FlyToSelected monsters={monsters} selection={selection} markerRefs={markerRefs} />
        <FocusZone zonas={zonas} focus={zoneFocus} />

        {/* zonas guardadas en MongoDB (GeoJSON Polygon) */}
        {zonas.map((zona) => {
          const color = zoneColor(zona.nivelRiesgo)
          const active = zona.id === activeZoneId
          return (
            <Polygon
              key={`${zona.id}-${zona.updatedAt}`}
              positions={toLatLngs(zona.geometry.coordinates[0])}
              pathOptions={{
                color,
                weight: active ? 3 : 2,
                dashArray: active ? null : "6 6",
                fillColor: color,
                fillOpacity: active ? 0.2 : 0.08,
              }}
            >
              <Tooltip sticky className="hud-tooltip">
                <strong>{zona.name}</strong>
                <br />
                Riesgo {zona.nivelRiesgo}/5 · {zona.totalMonstruos} monstruo(s)
              </Tooltip>
            </Polygon>
          )
        })}

        {/* rutas de movimiento (GeoJSON LineString) */}
        <MovementRoutes monsters={monsters} selectedId={selection?.id} />

        {/* ubicaciones exactas (GeoJSON Point) */}
        <LiveFeatures.Provider value={liveById}>
          {monsters.map((feature) => (
            <MonsterMarker
              key={feature.properties.id}
              feature={feature}
              selected={feature.properties.id === selection?.id}
              onSelect={onSelect}
              categorias={categorias}
              onUpdate={onUpdate}
              onDelete={onDelete}
              registerMarker={registerMarker}
            />
          ))}
        </LiveFeatures.Provider>

        {pickedPoint && Number.isFinite(pickedPoint.lat) && Number.isFinite(pickedPoint.lng) && (
          <Marker position={[pickedPoint.lat, pickedPoint.lng]} icon={pickedIcon} interactive={false} />
        )}
      </MapContainer>

      {/* decoracion HUD encima del mapa (no recibe clics) */}
      <div className="map-overlay" aria-hidden="true">
        <span className="map-crosshair" />
        <span className="map-scan" />
      </div>

      <div className="map-readout">
        <span ref={latRef}>LAT --.-----</span>
        <span ref={lngRef}>LNG ---.-----</span>
        <span>{monsters.length} OBJETIVOS</span>
        <span>{zonas.length} ZONAS</span>
      </div>
    </div>
  )
}

function ZoomControlRight() {
  const map = useMap()
  useEffect(() => {
    const control = L.control.zoom({ position: "topright", zoomInTitle: "Acercar", zoomOutTitle: "Alejar" })
    control.addTo(map)
    return () => control.remove()
  }, [map])
  return null
}
