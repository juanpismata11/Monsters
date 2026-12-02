"use strict"

const { validateBody } = require("./validate")

const categoriaSchema = {
  name: { label: "nombre", type: "string", required: true, min: 2, max: 50 },
  descripcion: { label: "descripcion", type: "string", max: 300 },
  color: {
    label: "color",
    type: "string",
    pattern: /^#[0-9a-f]{6}$/i,
    patternMessage: "El color debe tener el formato #RRGGBB"
  }
}

module.exports = {
  validateCreateCategoria: validateBody(categoriaSchema),
  validateUpdateCategoria: validateBody(categoriaSchema, { partial: true })
}
