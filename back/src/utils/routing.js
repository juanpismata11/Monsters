"use strict"

const { simplify, round6 } = require("./geo")

// Rutas por calles y carreteras reales con OSRM (Open Source Routing Machine).
// Por defecto se usa el servidor publico de demostracion; se puede cambiar con OSRM_URL.
// ROUTING_PROVIDER=none desactiva OSRM (pruebas o sin internet): la ruta es en linea recta.
const OSRM_URL = (process.env.OSRM_URL || "https://router.project-osrm.org").replace(/\/$/, "")
const TIMEOUT_MS = 10000

function routingEnabled(){
  return process.env.ROUTING_PROVIDER !== "none"
}

async function osrmRoute(points){
  const path = points.map(([lng, lat]) => `${lng},${lat}`).join(";")
  const response = await fetch(`${OSRM_URL}/route/v1/driving/${path}?overview=full&geometries=geojson`, {
    headers: { "User-Agent": "centinela-monstruos/1.0 (proyecto escolar)" },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })

  if(!response.ok){
    throw new Error(`OSRM respondio ${response.status}`)
  }

  const body = await response.json()

  if(body.code !== "Ok" || !body.routes?.length){
    throw new Error(`OSRM no encontro ruta (${body.code})`)
  }

  return body.routes[0].geometry.coordinates
}

// ruta que pasa por todos los puntos [lng, lat] en orden.
// Devuelve { coordinates, viaCalles }: viaCalles = false si se uso la linea recta de respaldo
async function routeThrough(points){
  if(routingEnabled()){
    try{
      const road = await osrmRoute(points)
      // OSRM empieza y termina en la calle mas cercana: se agregan el origen y el destino exactos
      const coordinates = simplify([points[0], ...road, points[points.length - 1]])
        .map(([lng, lat]) => [round6(lng), round6(lat)])

      return { coordinates: dedupe(coordinates), viaCalles: true }
    } catch(error){
      console.warn(`[rutas] OSRM no disponible, se usa linea recta: ${error.message}`)
    }
  }

  return { coordinates: dedupe(points.map(([lng, lat]) => [round6(lng), round6(lat)])), viaCalles: false }
}

// quita puntos repetidos seguidos
function dedupe(coords){
  return coords.filter((point, i) => i === 0 || point[0] !== coords[i - 1][0] || point[1] !== coords[i - 1][1])
}

module.exports = { routeThrough, routingEnabled }
