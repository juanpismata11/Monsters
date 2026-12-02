import { useEffect, useState } from "react"
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet"
import "leaflet/dist/leaflet.css"

const REFRESH_MS = 5 * 60 * 1000 // 5 minutos

// color del punto segun el nivel de amenaza (1 a 5)
const THREAT_COLORS = {
  1: "#2e9e5b",
  2: "#8bbf3a",
  3: "#e0b000",
  4: "#e8702a",
  5: "#d62f2f",
}

export default function MapView() {
  const [monsters, setMonsters] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function loadMonsters() {
      try {
        const res = await fetch("/api/monsters/geojson")

        if (!res.ok) throw new Error(`Error ${res.status}`)

        const collection = await res.json()

        if (!cancelled) {
          setMonsters(collection.features)
          setError(null)
        }
      } catch (err) {
        if (!cancelled) setError(`No se pudieron cargar los monstruos (${err.message})`)
      }
    }

    loadMonsters()
    // se vuelve a consultar para que aparezcan los monstruos recien creados
    const timer = setInterval(loadMonsters, REFRESH_MS)

    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return (
    <div style={{ position: "relative" }}>
      {error && <div className="map-error">{error}</div>}

      <MapContainer center={[21.122, -101.68]} zoom={13} style={{ height: "100vh", width: "100%" }}>
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {monsters.map(({ geometry, properties }) => {
          // GeoJSON guarda [lng, lat]; Leaflet usa [lat, lng]
          const [lng, lat] = geometry.coordinates
          const color = THREAT_COLORS[properties.nivelAmenaza] || "#666"

          return (
            <CircleMarker
              key={properties.id}
              center={[lat, lng]}
              radius={6 + properties.nivelAmenaza * 2}
              pathOptions={{ color, fillColor: color, fillOpacity: 0.7, weight: 2 }}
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
      </MapContainer>
    </div>
  )
}
