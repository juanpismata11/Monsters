"use strict"

const { validateBody, validateQuery } = require("./validate")
const { validatePoint } = require("./geo.rules")
const { validateImagen } = require("./image.rules")
const { PATRONES, VELOCIDAD_MAX } = require("../models/movimiento.schema")

// movimiento: { patron: "estatico" | "oceano" | "patrulla" | "deambular", velocidad?: km/h }
// la ruta la calcula el servidor; el cliente solo elige el patron y la velocidad
function validateMovimiento(value, errors){
  if(typeof value !== "object" || value === null || Array.isArray(value)){
    errors.push("El campo movimiento debe ser un objeto { patron, velocidad }")
    return
  }

  const extra = Object.keys(value).filter((key) => key !== "patron" && key !== "velocidad")
  if(extra.length > 0){
    errors.push(`Campos no permitidos en movimiento: ${extra.join(", ")}`)
  }

  if(!PATRONES.includes(value.patron)){
    errors.push(`El patron de movimiento debe ser uno de: ${PATRONES.join(", ")}`)
  }

  if(value.velocidad !== undefined && (!Number.isInteger(value.velocidad) || value.velocidad < 1 || value.velocidad > VELOCIDAD_MAX)){
    errors.push(`La velocidad debe ser un numero entero entre 1 y ${VELOCIDAD_MAX} km/h`)
  }
}
const AppError = require("../utils/appError")

const monsterSchema = {
  name: { label: "nombre", type: "string", required: true, min: 2, max: 80 },
  especie: { label: "especie", type: "string", required: true, min: 2, max: 80 },
  descripcion: { label: "descripcion", type: "string", required: true, min: 2, max: 400 },
  nivelAmenaza: { label: "nivel de amenaza", type: "integer", required: true, min: 1, max: 5 },
  imagen: { label: "imagen", type: "custom", check: validateImagen },
  categoria: { label: "categoria", type: "objectId", required: true },
  movimiento: { label: "movimiento", type: "custom", check: validateMovimiento },
  location: { label: "ubicacion", type: "custom", required: true, check: validatePoint }
}

// GET /api/monsters?search=&category=&nivelAmenaza=&zona=
const monsterQuerySchema = {
  search: { type: "string", max: 80 },
  category: { type: "objectId" },
  nivelAmenaza: { type: "integer", min: 1, max: 5 },
  zona: { type: "objectId" }
}

// GET /api/monsters/near?lng=&lat=&maxDistance=
function validateNearQuery(req, res, next){
  const errors = []
  const { lng, lat, maxDistance } = req.query

  const lngNum = Number(lng)
  const latNum = Number(lat)

  if(lng === undefined || lng === "" || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180){
    errors.push("El parametro lng es obligatorio y debe estar entre -180 y 180")
  }

  if(lat === undefined || lat === "" || !Number.isFinite(latNum) || latNum < -90 || latNum > 90){
    errors.push("El parametro lat es obligatorio y debe estar entre -90 y 90")
  }

  if(maxDistance !== undefined){
    const distance = Number(maxDistance)

    if(!Number.isFinite(distance) || distance <= 0){
      errors.push("El parametro maxDistance debe ser un numero mayor a 0 (en metros)")
    }
  }

  if(errors.length > 0){

    return next(new AppError(400, "Los parametros de busqueda no son validos", errors))
  }

  next()
}

module.exports = {
  validateCreateMonster: validateBody(monsterSchema),
  validateUpdateMonster: validateBody(monsterSchema, { partial: true }),
  validateMonsterQuery: validateQuery(monsterQuerySchema),
  validateNearQuery
}
