"use strict"

const mongoose = require("mongoose")
const { baseSchemaOptions } = require("./schema.options")

const ESTADOS = ["pendiente", "verificado", "descartado"]

// reporte de un cazador que vio a un monstruo
// relaciones por referencia: avistamiento -> monstruo, avistamiento -> cazador, avistamiento -> usuario
const avistamientoSchema = new mongoose.Schema(
  {
    monster: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Monster",
      required: [true, "El monstruo es obligatorio"]
    },
    cazador: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Cazador",
      required: [true, "El cazador es obligatorio"]
    },
    fecha: {
      type: Date,
      required: [true, "La fecha es obligatoria"]
    },
    estado: {
      type: String,
      enum: ESTADOS,
      default: "pendiente"
    },
    notas: {
      type: String,
      trim: true,
      maxlength: 400,
      default: ""
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  baseSchemaOptions
)

const AvistamientoModel = mongoose.model("Avistamiento", avistamientoSchema, "avistamientos")

module.exports = AvistamientoModel
module.exports.ESTADOS = ESTADOS
