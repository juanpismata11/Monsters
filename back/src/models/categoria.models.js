"use strict"

const mongoose = require("mongoose")
const { baseSchemaOptions } = require("./schema.options")

// categoria de monstruo (Kaiju, Angel, Bioarma...). Los monstruos la referencian por ObjectId
const categoriaSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      unique: true,
      trim: true,
      maxlength: 50
    },
    descripcion: {
      type: String,
      trim: true,
      maxlength: 300,
      default: ""
    },
    color: {
      type: String,
      trim: true,
      match: [/^#[0-9a-f]{6}$/i, "El color debe tener el formato #RRGGBB"],
      default: "#2de2e6"
    }
  },
  baseSchemaOptions
)

const CategoriaModel = mongoose.model("Categoria", categoriaSchema, "categorias")

module.exports = CategoriaModel
