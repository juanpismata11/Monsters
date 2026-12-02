"use strict"

const AppError = require("../utils/appError")

const MONSTER_FIELDS = ["name", "especie", "descripcion", "nivelAmenaza", "location"]

const NIVEL_MIN = 1
const NIVEL_MAX = 5

// location debe ser GeoJSON: { type: "Point", coordinates: [lng, lat] }
function validateLocation(location, errors){
  if(typeof location !== "object" || location === null || Array.isArray(location)){
    errors.push("La ubicacion debe ser un objeto GeoJSON { type: 'Point', coordinates: [lng, lat] }")
    return
  }

  if(location.type !== undefined && location.type !== "Point"){
    errors.push("El tipo de ubicacion solo puede ser 'Point'")
  }

  const { coordinates } = location

  if(
    !Array.isArray(coordinates) ||
    coordinates.length !== 2 ||
    !coordinates.every((c) => typeof c === "number" && Number.isFinite(c))
  ){
    errors.push("Las coordenadas deben ser un arreglo de dos numeros [lng, lat]")
    return
  }

  const [lng, lat] = coordinates

  if(lng < -180 || lng > 180){
    errors.push("La longitud debe estar entre -180 y 180")
  }

  if(lat < -90 || lat > 90){
    errors.push("La latitud debe estar entre -90 y 90")
  }
}

function validateText(body, field, label, max, errors){
  if(body[field] === undefined) return

  if(typeof body[field] !== "string" || body[field].trim().length < 2){
    errors.push(`${label} debe de contener por lo menos 2 caracteres`)
  } else if(body[field].trim().length > max){
    errors.push(`${label} no debe de superar los ${max} caracteres`)
  }
}

function validateMonsterPayload(options = {}){
  const { partial = false } = options

  return function monsterPayloadValidator(req, res, next){
    const errors = []
    const body = req.body || {}

    if(partial){
      const providedFields = MONSTER_FIELDS.filter(
        (field) => body[field] !== undefined
      )

      if(providedFields.length === 0){
        errors.push("Debes ingresar al menos un campo para actualizar")
      }
    } else {
      MONSTER_FIELDS.forEach((field) => {
        if(body[field] === undefined || body[field] === null || body[field] === ""){
          errors.push(`El campo ${field} es obligatorio`)
        }
      })
    }

    const unknownFields = Object.keys(body).filter(
      (field) => !MONSTER_FIELDS.includes(field)
    )

    if(unknownFields.length > 0){
      errors.push(`Campos no permitidos: ${unknownFields.join(", ")}`)
    }

    validateText(body, "name", "El nombre", 80, errors)
    validateText(body, "especie", "La especie", 80, errors)
    validateText(body, "descripcion", "La descripcion", 400, errors)

    if(body.nivelAmenaza !== undefined){
      if(
        !Number.isInteger(body.nivelAmenaza) ||
        body.nivelAmenaza < NIVEL_MIN ||
        body.nivelAmenaza > NIVEL_MAX
      ){
        errors.push(`El nivel de amenaza debe ser un entero entre ${NIVEL_MIN} y ${NIVEL_MAX}`)
      }
    }

    if(body.location !== undefined){
      validateLocation(body.location, errors)
    }

    if(errors.length > 0){
      return next(
        new AppError(400, "La informacion enviada no es valida", errors)
      )
    }

    next()
  }
}

// GET /near?lng=..&lat=..&maxDistance=..
function validateNearQuery(req, res, next){
  const errors = []
  const { lng, lat, maxDistance } = req.query

  const lngNum = Number(lng)
  const latNum = Number(lat)

  if(lng === undefined || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180){
    errors.push("El parametro lng es obligatorio y debe estar entre -180 y 180")
  }

  if(lat === undefined || !Number.isFinite(latNum) || latNum < -90 || latNum > 90){
    errors.push("El parametro lat es obligatorio y debe estar entre -90 y 90")
  }

  if(maxDistance !== undefined){
    const distance = Number(maxDistance)

    if(!Number.isFinite(distance) || distance <= 0){
      errors.push("El parametro maxDistance debe ser un numero mayor a 0 (en metros)")
    }
  }

  if(errors.length > 0){
    return next(
      new AppError(400, "Los parametros de busqueda no son validos", errors)
    )
  }

  next()
}

module.exports = {
  validateMonsterPayload,
  validateCreateMonster: validateMonsterPayload(),
  validateUpdateMonster: validateMonsterPayload({ partial: true }),
  validateNearQuery
}
