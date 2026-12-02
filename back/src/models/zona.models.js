"use strict"

const mongoose = require("mongoose")
const { baseSchemaOptions } = require("./schema.options")

// Zona de riesgo dibujada en el mapa: GeoJSON Polygon con vertices [longitud, latitud]
const zonaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: 80
    },
    descripcion: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    nivelRiesgo: {
      type: Number,
      min: 1,
      max: 5,
      default: 3
    },
    geometry: {
      type: {
        type: String,
        enum: ["Polygon"],
        default: "Polygon"
      },
      coordinates: {
        type: [[[Number]]], // [ [ [lng, lat], [lng, lat], ... ] ]
        required: true
      }
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  },
  baseSchemaOptions
)

zonaSchema.index({ geometry: "2dsphere" })

const ZonaModel = mongoose.model("Zona", zonaSchema, "zonas")

module.exports = ZonaModel
