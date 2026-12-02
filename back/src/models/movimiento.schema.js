"use strict"

const mongoose = require("mongoose")

const PATRONES = ["estatico", "oceano", "patrulla", "deambular"]
const VELOCIDAD_DEFAULT = 40 // km/h
const VELOCIDAD_MAX = 2000

// ruta del monstruo: GeoJSON LineString con vertices [longitud, latitud]
const rutaSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["LineString"], required: true },
    coordinates: { type: [[Number]], required: true }
  },
  { _id: false }
)

// subdocumento "movimiento" de un monstruo (la posicion se calcula, ver movement.service.js)
const movimientoSchema = new mongoose.Schema(
  {
    patron: { type: String, enum: PATRONES, default: "estatico" },
    velocidad: { type: Number, min: 1, max: VELOCIDAD_MAX, default: VELOCIDAD_DEFAULT }, // km/h
    inicio: { type: Date }, // momento desde el que se mide el avance
    offset: { type: Number, default: 0 }, // metros ya recorridos en "inicio"
    ruta: { type: rutaSchema, default: undefined },
    distanciaTotal: { type: Number }, // metros
    ciclico: { type: Boolean, default: false }, // true = la ruta se repite (patrulla)
    destino: { type: String, trim: true },
    viaCalles: { type: Boolean }, // false = linea recta de respaldo
    llego: { type: Boolean, default: false }
  },
  { _id: false }
)

module.exports = { movimientoSchema, PATRONES, VELOCIDAD_DEFAULT, VELOCIDAD_MAX }
