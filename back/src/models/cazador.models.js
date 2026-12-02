"use strict"

const mongoose = require("mongoose")
const { baseSchemaOptions } = require("./schema.options")

const RANGOS = ["Novato", "Veterano", "Elite", "Leyenda"]

// cazador de monstruos que puede reportar avistamientos
const cazadorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: 80
    },
    especialidad: {
      type: String,
      required: [true, "La especialidad es obligatoria"],
      trim: true,
      maxlength: 80
    },
    rango: {
      type: String,
      enum: RANGOS,
      default: "Novato"
    },
    telefono: {
      type: String,
      trim: true,
      maxlength: 20,
      default: ""
    },
    activo: {
      type: Boolean,
      default: true
    }
  },
  baseSchemaOptions
)

const CazadorModel = mongoose.model("Cazador", cazadorSchema, "cazadores")

module.exports = CazadorModel
module.exports.RANGOS = RANGOS
