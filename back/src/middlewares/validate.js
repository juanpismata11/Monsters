"use strict"

const AppError = require("../utils/appError")
const { isObjectId } = require("../utils/objectId")

// Validador generico. Cada entidad define un "schema" con reglas por campo:
//   { label, type, required, min, max, values, pattern, patternMessage, check }
// tipos: string | integer | boolean | objectId | date | enum | custom

function isEmpty(value){
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "")
}

function checkRule(value, rule, errors){
  const label = rule.label

  switch(rule.type){
    case "string": {
      if(typeof value !== "string"){
        errors.push(`El campo ${label} debe ser texto`)
        return
      }

      const length = value.trim().length

      if(rule.min !== undefined && length < rule.min){
        errors.push(`El campo ${label} debe contener por lo menos ${rule.min} caracteres`)
      }

      if(rule.max !== undefined && length > rule.max){
        errors.push(`El campo ${label} no debe superar los ${rule.max} caracteres`)
      }

      if(rule.pattern && !rule.pattern.test(value.trim())){
        errors.push(rule.patternMessage || `El campo ${label} no tiene un formato valido`)
      }
      break
    }

    case "integer":
      if(!Number.isInteger(value) || value < rule.min || value > rule.max){
        errors.push(`El campo ${label} debe ser un numero entero entre ${rule.min} y ${rule.max}`)
      }
      break

    case "boolean":
      if(typeof value !== "boolean"){
        errors.push(`El campo ${label} debe ser verdadero o falso`)
      }
      break

    case "objectId":
      if(!isObjectId(value)){
        errors.push(`El campo ${label} no es un identificador valido`)
      }
      break

    case "date":
      if(typeof value !== "string" || Number.isNaN(Date.parse(value))){
        errors.push(`El campo ${label} debe ser una fecha valida`)
      }
      break

    case "enum":
      if(!rule.values.includes(value)){
        errors.push(`El campo ${label} debe ser uno de: ${rule.values.join(", ")}`)
      }
      break

    case "custom":
      rule.check(value, errors)
      break

    default:
      throw new Error(`Tipo de regla desconocido: ${rule.type}`)
  }
}

// valida req.body. partial = true para PATCH (solo se validan los campos enviados)
function validateBody(schema, { partial = false } = {}){
  const fields = Object.keys(schema)

  return function bodyValidator(req, res, next){
    const body = req.body ?? {}
    const errors = []

    if(typeof body !== "object" || Array.isArray(body)){
      return next(new AppError(400, "El cuerpo de la peticion debe ser un objeto JSON"))
    }

    const unknownFields = Object.keys(body).filter((field) => !fields.includes(field))

    if(unknownFields.length > 0){
      errors.push(`Campos no permitidos: ${unknownFields.join(", ")}`)
    }

    if(partial && !fields.some((field) => body[field] !== undefined)){
      errors.push("Debes enviar al menos un campo para actualizar")
    }

    for(const field of fields){
      const rule = schema[field]
      const value = body[field]

      if(isEmpty(value)){
        if(rule.required && (!partial || value !== undefined)){
          errors.push(`El campo ${rule.label} es obligatorio`)
        }
        continue
      }

      checkRule(value, rule, errors)
    }

    if(errors.length > 0){
      return next(new AppError(400, "La informacion enviada no es valida", errors))
    }

    next()
  }
}

// valida req.query (todo llega como texto)
function validateQuery(schema){
  return function queryValidator(req, res, next){
    const errors = []

    for(const [field, rule] of Object.entries(schema)){
      const raw = req.query[field]

      if(isEmpty(raw)) continue

      if(typeof raw !== "string"){
        errors.push(`El parametro ${field} solo puede enviarse una vez`)
        continue
      }

      const value = rule.type === "integer" ? Number(raw) : raw

      checkRule(value, { ...rule, label: field }, errors)
    }

    if(errors.length > 0){
      return next(new AppError(400, "Los parametros de busqueda no son validos", errors))
    }

    next()
  }
}

// /:id debe ser un ObjectId valido
function validateIdParam(req, res, next){
  if(!isObjectId(req.params.id)){
    return next(new AppError(400, `El id "${req.params.id}" no es un identificador valido`))
  }

  next()
}

module.exports = { validateBody, validateQuery, validateIdParam }
