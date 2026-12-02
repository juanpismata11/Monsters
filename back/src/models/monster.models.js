"use strict"

const mongoose = require("mongoose")
const { baseSchemaOptions } = require("./schema.options")
const { movimientoSchema } = require("./movimiento.schema")

// Ubicacion exacta: cada monstruo avistado es un GeoJSON Point [longitud, latitud]
const monsterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: 80
    },
    especie: {
      type: String,
      required: [true, "La especie es obligatoria"],
      trim: true,
      maxlength: 80
    },
    descripcion: {
      type: String,
      required: [true, "La descripcion es obligatoria"],
      trim: true,
      maxlength: 400
    },
    // imagen del monstruo: URL publica (https://...) o imagen subida desde la app,
    // guardada en MongoDB como data URL (data:image/jpeg;base64,...). Vacio = sin imagen
    imagen: {
      type: String,
      trim: true,
      default: ""
    },
    nivelAmenaza: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    // relacion por referencia: monstruo -> categoria
    categoria: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Categoria",
      required: [true, "La categoria es obligatoria"]
    },
    // relacion por referencia: monstruo -> usuario que lo registro
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    // patron de movimiento y ruta (GeoJSON LineString); "location" es la posicion actual
    movimiento: {
      type: movimientoSchema,
      default: () => ({ patron: "estatico" })
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number], // [longitud, latitud]
        required: true
      }
    }
  },
  baseSchemaOptions
)

// indice geoespacial: permite consultas $near y $geoWithin
monsterSchema.index({ location: "2dsphere" })

const MonsterModel = mongoose.model("Monster", monsterSchema)

module.exports = MonsterModel
