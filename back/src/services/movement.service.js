"use strict"

const MonsterModel = require("../models/monster.models")
const { PATRONES, VELOCIDAD_DEFAULT } = require("../models/movimiento.schema")
const { haversine, destinationPoint, routeState, compassName } = require("../utils/geo")
const { routeThrough } = require("../utils/routing")

// Patrones de movimiento de un monstruo:
//   estatico   -> no se mueve
//   oceano     -> avanza por carreteras hacia la costa mas cercana y se detiene al llegar
//   patrulla   -> recorre en bucle calles cercanas (a 0.5-1.3 km) y vuelve a empezar
//   deambular  -> se aleja 8-15 km en una direccion al azar y se detiene
//
// La posicion NO se guarda segundo a segundo: se calcula con
//   distancia = offset + velocidad * (ahora - inicio)
// sobre la ruta (GeoJSON LineString). Un temporizador copia esa posicion a "location"
// cada 15 s para que los filtros geoespaciales ($geoWithin, $near) sigan siendo correctos.

// puntos de costa a los que se puede llegar por carretera
const COSTAS = [
  { nombre: "Manzanillo", mar: "Océano Pacífico", coordinates: [-104.3365, 19.0560] },
  { nombre: "Puerto Vallarta", mar: "Océano Pacífico", coordinates: [-105.2450, 20.6380] },
  { nombre: "Mazatlán", mar: "Océano Pacífico", coordinates: [-106.4300, 23.2150] },
  { nombre: "Lázaro Cárdenas", mar: "Océano Pacífico", coordinates: [-102.1700, 17.9400] },
  { nombre: "Acapulco", mar: "Océano Pacífico", coordinates: [-99.8900, 16.8480] },
  { nombre: "Tampico", mar: "Golfo de México", coordinates: [-97.8000, 22.2600] },
  { nombre: "Veracruz", mar: "Golfo de México", coordinates: [-96.1250, 19.1850] },
  { nombre: "Coatzacoalcos", mar: "Golfo de México", coordinates: [-94.4100, 18.1550] },
  { nombre: "Ensenada", mar: "Océano Pacífico", coordinates: [-116.6250, 31.8550] },
  { nombre: "Cancún", mar: "Mar Caribe", coordinates: [-86.7700, 21.1400] }
]

const random = (min, max) => min + Math.random() * (max - min)

function nearestCoast(origin){
  return COSTAS.reduce((best, costa) => {
    const distance = haversine(origin, costa.coordinates)
    return !best || distance < best.distance ? { ...costa, distance } : best
  }, null)
}

// calcula la ruta del patron a partir de la ubicacion actual
async function planRoute(patron, origin){
  if(patron === "oceano"){
    const costa = nearestCoast(origin)
    const { coordinates, viaCalles } = await routeThrough([origin, costa.coordinates])
    return { coordinates, viaCalles, ciclico: false, destino: `${costa.mar} · ${costa.nombre}` }
  }

  if(patron === "patrulla"){
    // 4 puntos alrededor (uno por cuadrante) y regreso al origen
    const start = random(0, 90)
    const waypoints = [0, 1, 2, 3].map((i) => destinationPoint(origin, start + i * 90 + random(-20, 20), random(500, 1300)))
    const { coordinates, viaCalles } = await routeThrough([origin, ...waypoints, origin])
    return { coordinates, viaCalles, ciclico: true, destino: "Patrulla urbana (en bucle)" }
  }

  if(patron === "deambular"){
    const rumbo = random(0, 360)
    const target = destinationPoint(origin, rumbo, random(8000, 15000))
    const { coordinates, viaCalles } = await routeThrough([origin, target])
    return { coordinates, viaCalles, ciclico: false, destino: `Deambula hacia el ${compassName(rumbo)}` }
  }

  throw new Error(`Patron de movimiento desconocido: ${patron}`)
}

// arma el subdocumento "movimiento" a partir de lo que manda el cliente: { patron, velocidad }
async function buildMovimiento(input, origin, inicio = new Date()){
  const patron = input?.patron || "estatico"
  const velocidad = input?.velocidad || VELOCIDAD_DEFAULT

  if(patron === "estatico"){
    return { patron, velocidad }
  }

  const plan = await planRoute(patron, origin)

  return {
    patron,
    velocidad,
    inicio,
    offset: 0,
    ruta: { type: "LineString", coordinates: plan.coordinates },
    distanciaTotal: Math.round(routeState({ patron, velocidad, inicio, ciclico: plan.ciclico, ruta: { coordinates: plan.coordinates } }, inicio).total),
    ciclico: plan.ciclico,
    destino: plan.destino,
    viaCalles: plan.viaCalles,
    llego: false
  }
}

// cambio de velocidad sin "saltos": lo recorrido hasta ahora pasa a ser el offset
function changeSpeed(movimiento, velocidad, now = new Date()){
  const state = routeState(movimiento, now)
  movimiento.offset = state ? (movimiento.ciclico ? state.distance : Math.min(state.traveled, state.total)) : 0
  movimiento.inicio = now
  movimiento.velocidad = velocidad
}

// posicion actual de un monstruo (la guardada si esta estatico)
function currentCoordinates(monster, now = new Date()){
  return routeState(monster.movimiento, now)?.coordinates || monster.location.coordinates
}

// copia la posicion calculada a "location" de todos los monstruos en movimiento
async function advanceAll(now = new Date()){
  const moving = await MonsterModel
    .find({ "movimiento.patron": { $ne: "estatico" }, "movimiento.llego": { $ne: true } })
    .select("movimiento location")
    .lean()

  const operations = []

  for(const monster of moving){
    const state = routeState(monster.movimiento, now)
    if(!state) continue

    const update = { "location.coordinates": state.coordinates }
    if(state.llego) update["movimiento.llego"] = true

    // timestamps: false -> moverse no cuenta como "edicion" (no cambia updatedAt)
    operations.push({ updateOne: { filter: { _id: monster._id }, update: { $set: update }, timestamps: false } })
  }

  if(operations.length > 0){
    await MonsterModel.bulkWrite(operations)
  }

  return operations.length
}

const TICK_MS = 15000

function startMovementTicker(intervalMs = TICK_MS){
  const tick = () => advanceAll().catch((error) => console.error("[movimiento]", error.message))
  tick()
  const timer = setInterval(tick, intervalMs)
  timer.unref() // no impide que el proceso termine
  return () => clearInterval(timer)
}

module.exports = {
  PATRONES,
  COSTAS,
  nearestCoast,
  planRoute,
  buildMovimiento,
  changeSpeed,
  currentCoordinates,
  advanceAll,
  startMovementTicker
}
