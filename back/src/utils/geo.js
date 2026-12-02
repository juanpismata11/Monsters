"use strict"

// Utilidades geograficas sobre coordenadas GeoJSON [longitud, latitud].
// IMPORTANTE: front/src/movement/geo.js tiene una copia de positionAt/routeState;
// si cambias el calculo de la posicion aqui, cambialo tambien alla.

const EARTH_RADIUS = 6371008.8 // metros
const toRad = (deg) => (deg * Math.PI) / 180
const toDeg = (rad) => (rad * 180) / Math.PI

// distancia sobre la esfera entre dos puntos [lng, lat], en metros
function haversine([lng1, lat1], [lng2, lat2]){
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS * Math.asin(Math.min(1, Math.sqrt(a)))
}

// rumbo inicial de a hacia b, en grados (0 = norte, 90 = este)
function bearing([lng1, lat1], [lng2, lat2]){
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2))
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1))
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

// punto a "distance" metros de origin con rumbo "deg"
function destinationPoint([lng, lat], deg, distance){
  const d = distance / EARTH_RADIUS
  const b = toRad(deg)
  const lat1 = toRad(lat)
  const lng1 = toRad(lng)
  const lat2 = Math.asin(Math.sin(lat1) * Math.cos(d) + Math.cos(lat1) * Math.sin(d) * Math.cos(b))
  const lng2 = lng1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(lat1), Math.cos(d) - Math.sin(lat1) * Math.sin(lat2))
  return [round6(((toDeg(lng2) + 540) % 360) - 180), round6(toDeg(lat2))]
}

const round6 = (n) => Math.round(n * 1e6) / 1e6

// distancias acumuladas desde el inicio de la linea: [0, d01, d01+d12, ...]
function cumulativeDistances(coords){
  const cum = [0]
  for(let i = 1; i < coords.length; i++){
    cum.push(cum[i - 1] + haversine(coords[i - 1], coords[i]))
  }
  return cum
}

// punto que esta a "distance" metros del inicio de la linea (interpolacion en el tramo)
function positionAt(coords, cum, distance){
  const total = cum[cum.length - 1]
  if(distance <= 0) return { coordinates: coords[0], index: 0, heading: coords.length > 1 ? bearing(coords[0], coords[1]) : 0 }
  if(distance >= total){
    const n = coords.length - 1
    return { coordinates: coords[n], index: n, heading: n > 0 ? bearing(coords[n - 1], coords[n]) : 0 }
  }

  // busqueda binaria del tramo [i, i+1] que contiene la distancia
  let lo = 0
  let hi = cum.length - 1
  while(hi - lo > 1){
    const mid = (lo + hi) >> 1
    if(cum[mid] <= distance) lo = mid
    else hi = mid
  }

  const segment = cum[hi] - cum[lo]
  const t = segment === 0 ? 0 : (distance - cum[lo]) / segment
  const [lng1, lat1] = coords[lo]
  const [lng2, lat2] = coords[hi]

  return {
    coordinates: [round6(lng1 + (lng2 - lng1) * t), round6(lat1 + (lat2 - lat1) * t)],
    index: lo,
    heading: bearing(coords[lo], coords[hi])
  }
}

// estado de un movimiento en el instante "now":
//   distancia recorrida = offset + velocidad * tiempo transcurrido
//   ruta ciclica (patrulla) -> da vueltas; ruta normal -> se detiene al final
function routeState(movimiento, now = Date.now()){
  if(!movimiento || movimiento.patron === "estatico" || !movimiento.ruta?.coordinates?.length) return null

  const coords = movimiento.ruta.coordinates
  const cum = cumulativeDistances(coords)
  const total = cum[cum.length - 1]
  const elapsedHours = Math.max(0, (new Date(now) - new Date(movimiento.inicio)) / 3_600_000)
  const traveled = (movimiento.offset || 0) + elapsedHours * movimiento.velocidad * 1000

  let distance
  let llego = false

  if(total === 0){
    distance = 0
    llego = !movimiento.ciclico
  } else if(movimiento.ciclico){
    distance = traveled % total
  } else {
    distance = Math.min(traveled, total)
    llego = traveled >= total
  }

  const position = positionAt(coords, cum, distance)

  return {
    ...position,
    distance,
    traveled,
    total,
    progreso: total === 0 ? 1 : distance / total,
    llego
  }
}

// simplificacion Douglas-Peucker (iterativa) para que las rutas largas pesen menos.
// tolerance en grados (0.00015 ~ 15 m)
function simplify(coords, tolerance = 0.00015){
  if(coords.length <= 2) return coords

  const keep = new Uint8Array(coords.length)
  keep[0] = 1
  keep[coords.length - 1] = 1
  const stack = [[0, coords.length - 1]]

  while(stack.length){
    const [start, end] = stack.pop()
    const [x1, y1] = coords[start]
    const [x2, y2] = coords[end]
    const dx = x2 - x1
    const dy = y2 - y1
    const length = Math.hypot(dx, dy)
    let maxDist = 0
    let maxIndex = -1

    for(let i = start + 1; i < end; i++){
      const [x, y] = coords[i]
      const dist = length === 0 ? Math.hypot(x - x1, y - y1) : Math.abs(dy * x - dx * y + x2 * y1 - y2 * x1) / length
      if(dist > maxDist){
        maxDist = dist
        maxIndex = i
      }
    }

    if(maxDist > tolerance && maxIndex !== -1){
      keep[maxIndex] = 1
      stack.push([start, maxIndex], [maxIndex, end])
    }
  }

  return coords.filter((_, i) => keep[i])
}

// nombre del rumbo en español (para describir el movimiento)
function compassName(deg){
  const names = ["norte", "noreste", "este", "sureste", "sur", "suroeste", "oeste", "noroeste"]
  return names[Math.round(deg / 45) % 8]
}

module.exports = {
  haversine,
  bearing,
  destinationPoint,
  cumulativeDistances,
  positionAt,
  routeState,
  simplify,
  compassName,
  round6
}
