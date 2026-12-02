// Calculo de la posicion de un monstruo sobre su ruta (GeoJSON LineString [lng, lat]).
// Es la misma formula que back/src/utils/geo.js (routeState): si cambias una, cambia la otra.
//   distancia recorrida = offset + velocidad (km/h) * horas desde "inicio"

const EARTH_RADIUS = 6371008.8
const toRad = (deg) => (deg * Math.PI) / 180
const toDeg = (rad) => (rad * 180) / Math.PI
const round6 = (n) => Math.round(n * 1e6) / 1e6

function haversine([lng1, lat1], [lng2, lat2]) {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)))
}

function bearing([lng1, lat1], [lng2, lat2]) {
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2))
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1))
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

// las distancias acumuladas de cada ruta se calculan una sola vez
const cumCache = new WeakMap()

function cumulativeDistances(coords) {
  let cum = cumCache.get(coords)
  if (!cum) {
    cum = [0]
    for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + haversine(coords[i - 1], coords[i]))
    cumCache.set(coords, cum)
  }
  return cum
}

function positionAt(coords, cum, distance) {
  const total = cum[cum.length - 1]
  if (distance <= 0) return { coordinates: coords[0], index: 0, heading: coords.length > 1 ? bearing(coords[0], coords[1]) : 0 }
  if (distance >= total) {
    const n = coords.length - 1
    return { coordinates: coords[n], index: n, heading: n > 0 ? bearing(coords[n - 1], coords[n]) : 0 }
  }

  let lo = 0
  let hi = cum.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (cum[mid] <= distance) lo = mid
    else hi = mid
  }

  const segment = cum[hi] - cum[lo]
  const t = segment === 0 ? 0 : (distance - cum[lo]) / segment
  const [lng1, lat1] = coords[lo]
  const [lng2, lat2] = coords[hi]

  return {
    coordinates: [round6(lng1 + (lng2 - lng1) * t), round6(lat1 + (lat2 - lat1) * t)],
    index: lo,
    heading: bearing(coords[lo], coords[hi]),
  }
}

// estado del movimiento en el instante "now" (ms); null si el monstruo esta estatico
export function routeState(movimiento, now) {
  if (!movimiento || movimiento.patron === "estatico" || !movimiento.ruta?.coordinates?.length) return null

  const coords = movimiento.ruta.coordinates
  const cum = cumulativeDistances(coords)
  const total = cum[cum.length - 1]
  const elapsedHours = Math.max(0, (now - Date.parse(movimiento.inicio)) / 3_600_000)
  const traveled = (movimiento.offset || 0) + elapsedHours * movimiento.velocidad * 1000

  let distance
  let llego = false
  if (total === 0) {
    distance = 0
    llego = !movimiento.ciclico
  } else if (movimiento.ciclico) {
    distance = traveled % total
  } else {
    distance = Math.min(traveled, total)
    llego = traveled >= total
  }

  return {
    ...positionAt(coords, cum, distance),
    distance,
    total,
    progreso: total === 0 ? 1 : distance / total,
    llego,
    vueltas: movimiento.ciclico && total > 0 ? Math.floor(traveled / total) : 0,
    // tiempo restante (hasta llegar, o hasta cerrar la vuelta en una patrulla)
    restanteMs: llego ? 0 : ((total - distance) / (movimiento.velocidad * 1000)) * 3_600_000,
  }
}

// feature GeoJSON con la posicion del instante "now" (y el estado en properties.live)
export function withLivePosition(feature, now) {
  const live = routeState(feature.properties.movimiento, now)
  if (!live) return feature
  return {
    ...feature,
    geometry: { type: "Point", coordinates: live.coordinates },
    live,
  }
}
