"use strict"
const mongoose = require("mongoose")

const monsterSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    especie: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    descripcion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400
    },
    nivelAmenaza: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        default: "Point"
      },
      coordinates: {
        type: [Number],
        required: true
      }
    },
  }, { 
    timestamps: true,
      toJSON: {
      versionKey: false,
      transform(doc, ret){
        ret.id = ret._id.toString();
        delete ret._id
        return ret
      }
    }
  }
)

//indice geoespacial: permite consultar por ceercania, las agregamos mas adelante
monsterSchema.index({location: "2dsphere"})

const MonsterModel = mongoose.model("Monster", monsterSchema)

module.exports = MonsterModel
