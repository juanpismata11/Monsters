"use strict"

const { validateBody, validateQuery } = require("./validate")
const { ESTADOS } = require("../models/avistamiento.models")

const avistamientoSchema = {
  monster: { label: "monstruo", type: "objectId", required: true },
  cazador: { label: "cazador", type: "objectId", required: true },
  fecha: { label: "fecha", type: "date", required: true },
  estado: { label: "estado", type: "enum", values: ESTADOS },
  notas: { label: "notas", type: "string", max: 400 }
}

const avistamientoQuerySchema = {
  estado: { type: "enum", values: ESTADOS },
  monster: { type: "objectId" },
  cazador: { type: "objectId" }
}

module.exports = {
  validateCreateAvistamiento: validateBody(avistamientoSchema),
  validateUpdateAvistamiento: validateBody(avistamientoSchema, { partial: true }),
  validateAvistamientoQuery: validateQuery(avistamientoQuerySchema)
}
