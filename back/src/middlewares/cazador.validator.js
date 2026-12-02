"use strict"

const { validateBody } = require("./validate")
const { RANGOS } = require("../models/cazador.models")

const cazadorSchema = {
  name: { label: "nombre", type: "string", required: true, min: 2, max: 80 },
  especialidad: { label: "especialidad", type: "string", required: true, min: 2, max: 80 },
  rango: { label: "rango", type: "enum", values: RANGOS },
  telefono: {
    label: "telefono",
    type: "string",
    pattern: /^[0-9+\-\s()]{7,20}$/,
    patternMessage: "El telefono solo puede tener numeros, espacios y los simbolos + - ( ) (7 a 20 caracteres)"
  },
  activo: { label: "activo", type: "boolean" }
}

module.exports = {
  validateCreateCazador: validateBody(cazadorSchema),
  validateUpdateCazador: validateBody(cazadorSchema, { partial: true })
}
