"use strict"

const { validateBody, validateQuery } = require("./validate")
const { validatePoint } = require("./geo.rules")
const { validateImagen } = require("./image.rules")
const AppError = require("../utils/appError")

const monsterSchema = {
  name: { label: "nombre", type: "string", required: true, min: 2, max: 80 },
  especie: { label: "especie", type: "string", required: true, min: 2, max: 80 },
  descripcion: { label: "descripcion", type: "string", required: true, min: 2, max: 400 },
  nivelAmenaza: { label: "nivel de amenaza", type: "integer", required: true, min: 1, max: 5 },
  imagen: { label: "imagen", type: "custom", check: validateImagen },
  categoria: { label: "categoria", type: "objectId", required: true },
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
