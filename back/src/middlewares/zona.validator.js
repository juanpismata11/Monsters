"use strict"

const { validateBody } = require("./validate")
const { validatePolygon } = require("./geo.rules")

const zonaSchema = {
  name: { label: "nombre", type: "string", required: true, min: 2, max: 80 },
  descripcion: { label: "descripcion", type: "string", max: 300 },
  nivelRiesgo: { label: "nivel de riesgo", type: "integer", min: 1, max: 5 },
  geometry: { label: "geometria", type: "custom", required: true, check: validatePolygon }
}

module.exports = {
  validateCreateZona: validateBody(zonaSchema),
  validateUpdateZona: validateBody(zonaSchema, { partial: true })
}
