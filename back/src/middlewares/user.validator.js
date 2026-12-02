"use strict"

const AppError = require("../utils/appError")

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const REGISTER_FIELDS = ["name", "email", "password"]
const LOGIN_FIELDS = ["email", "password"]

// revisa que vengan todos los campos y que no vengan campos extra
function checkFields(body, allowedFields, errors){
  allowedFields.forEach((field) => {
    if(!body[field]){
      errors.push(`El campo ${field} es obligatorio`)
    }
  })

  const unknownFields = Object.keys(body).filter(
    (field) => !allowedFields.includes(field)
  )

  if(unknownFields.length > 0){
    errors.push(`Campos no permitidos: ${unknownFields.join(", ")}`)
  }
}

function validateUserPayload(options = {}){
  const { partial = false } = options

  return function userPayloadValidator(req, res, next){
    const errors = []
    const body = req.body || {}

    if(partial){
      const providedFields = REGISTER_FIELDS.filter(
        (field) => body[field] !== undefined
      )

      if(providedFields.length === 0){
        errors.push("Debes ingresar al menos un campo para actualizar")
      }

      const unknownFields = Object.keys(body).filter(
        (field) => !REGISTER_FIELDS.includes(field)
      )

      if(unknownFields.length > 0){
        errors.push(`Campos no permitidos: ${unknownFields.join(", ")}`)
      }
    } else {
      checkFields(body, REGISTER_FIELDS, errors)
    }

    //nombre
    if(body.name !== undefined){
      if(typeof body.name !== "string" || body.name.trim().length < 2){
        errors.push("El nombre debe de contener por lo menos 2 caracteres")
      } else if(body.name.trim().length > 80){
        errors.push("El nombre no debe de superar los 80 caracteres")
      }
    }

    //correo
    if(body.email !== undefined){
      if(typeof body.email !== "string" || !EMAIL_REGEX.test(body.email.trim())){
        errors.push("El correo no tiene un formato valido")
      }
    }

    //contraseña
    if(body.password !== undefined){
      if(typeof body.password !== "string" || body.password.length < 6){
        errors.push("La contraseña debe de contener por lo menos 6 caracteres")
      } else if(body.password.length > 72){
        // bcrypt solo toma en cuenta los primeros 72 bytes
        errors.push("La contraseña no debe de superar los 72 caracteres")
      }
    }

    if(errors.length > 0){
      return next(
        new AppError(400, "La informacion enviada no es valida", errors)
      )
    }

    next()
  }
}

const validateRegisterPayload = validateUserPayload()

// POST /login
function validateLoginPayload(req, res, next){
  const errors = []
  const body = req.body || {}

  checkFields(body, LOGIN_FIELDS, errors)

  if(body.email !== undefined && typeof body.email !== "string"){
    errors.push("El correo debe de ser texto")
  }

  if(body.password !== undefined && typeof body.password !== "string"){
    errors.push("La contraseña debe de ser texto")
  }

  if(errors.length > 0){
    return next(
      new AppError(400, "La informacion enviada no es valida", errors)
    )
  }

  next()
}

module.exports = {
  validateUserPayload,
  validateRegisterPayload,
  validateLoginPayload
}
