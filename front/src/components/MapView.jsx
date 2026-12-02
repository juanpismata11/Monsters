import { useEffect, useRef } from "react"
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, useMap, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { THREAT_COLORS } from "./threatColors"

// marcador del punto elegido para el nuevo monstruo (sin depender de imagenes de leaflet)
const pickedIcon = L.divIcon({
  className: "picked-marker",
  html: "<span></span>",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
})

// clic en el mapa -> coordenadas para el formulario
function ClickHandler({ onMapClick }) {
  useMapEvents({
    click(e) {
      onMapClick({ lat: Number(e.latlng.lat.toFixed(6)), lng: Number(e.latlng.lng.toFixed(6)) })
    },
  })
  return null
}

// centra el mapa y abre el popup del monstruo seleccionado (desde la tabla)
function FlyToSelected({ monsters, selectedId, markerRefs }) {
  const map = useMap()

  useEffect(() => {
    if (!selectedId) return
    const feature = monsters.find((f) => f.properties.id === selectedId)
    if (!feature) return

    const [lng, lat] = feature.geometry.coordinates
    map.flyTo([lat, lng], Math.max(map.getZoom(), 15), { duration: 0.6 })
    markerRefs.current[selectedId]?.openPopup()
  }, [map, monsters, selectedId, markerRefs])

  return null
}

// si el resultado del filtro cambia, ajusta la vista a los monstruos encontrados
function FitToResults({ monsters }) {
  const map = useMap()
  const ids = monsters.map((f) => f.properties.id).join(",")

  useEffect(() => {
    if (monsters.length === 0) return
    const bounds = L.latLngBounds(monsters.map((f) => [f.geometry.coordinates[1], f.geometry.coordinates[0]]))
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 })
    // solo cuando cambia el conjunto de resultados
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, ids])

  return null
}

export default function MapView({ monsters, error, selectedId, onSelect, pickedPoint, onMapClick }) {
  const markerRefs = useRef({})

  return (
    <div className="map-view">
      {error && <div className="map-error">{error}</div>}
      <div className="map-hint">Haz clic en el mapa para ubicar un nuevo monstruo</div>

      <MapContainer center={[21.122, -101.68]} zoom={13} style={{ height: "100%", width: "100%" }}>
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <ClickHandler onMapClick={onMapClick} />
        <FitToResults monsters={monsters} />
        <FlyToSelected monsters={monsters} selectedId={selectedId} markerRefs={markerRefs} />

        {monsters.map(({ geometry, properties }) => {
          // GeoJSON guarda [lng, lat]; Leaflet usa [lat, lng]
          const [lng, lat] = geometry.coordinates
          const color = THREAT_COLORS[properties.nivelAmenaza] || "#666"
          const selected = properties.id === selectedId

          return (
            <CircleMarker
              key={properties.id}
              ref={(ref) => { markerRefs.current[properties.id] = ref }}
              center={[lat, lng]}
              radius={6 + properties.nivelAmenaza * 2}
              bubblingMouseEvents={false} // que el clic en un monstruo no mueva el punto del formulario
              pathOptions={{
                color: selected ? "#111" : color,
                fillColor: color,
                fillOpacity: 0.7,
                weight: selected ? 4 : 2,
              }}
              eventHandlers={{ click: () => onSelect(properties.id) }}
            >
              <Popup>
                <strong>{properties.name}</strong>
                <br />
                <em>{properties.especie}</em>
                <br />
                Nivel de amenaza: {properties.nivelAmenaza} / 5
                <p style={{ margin: "6px 0 0" }}>{properties.descripcion}</p>
              </Popup>
            </CircleMarker>
          )
        })}

        {pickedPoint && (
          <Marker position={[pickedPoint.lat, pickedPoint.lng]} icon={pickedIcon}>
            <Popup>Ubicación del nuevo monstruo</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
