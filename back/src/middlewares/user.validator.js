"use strict"

const { validateBody } = require("./validate")

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const userSchema = {
  name: { label: "nombre", type: "string", required: true, min: 2, max: 80 },
  email: {
    label: "correo",
    type: "string",
    required: true,
    max: 120,
    pattern: EMAIL_REGEX,
    patternMessage: "El correo no tiene un formato valido"
  },
  password: {
    label: "contraseña",
    type: "custom",
    required: true,
    check(value, errors){
      if(typeof value !== "string" || value.length < 6){
        errors.push("La contraseña debe contener por lo menos 6 caracteres")
      } else if(value.length > 72){
        // bcrypt solo toma en cuenta los primeros 72 bytes
        errors.push("La contraseña no debe superar los 72 caracteres")
      }
    }
  }
}

const loginSchema = {
  email: { label: "correo", type: "string", required: true, max: 120 },
  password: { label: "contraseña", type: "string", required: true, max: 72 }
}

module.exports = {
  validateRegisterPayload: validateBody(userSchema),
  validateUpdateUser: validateBody(userSchema, { partial: true }),
  validateLoginPayload: validateBody(loginSchema)
}
