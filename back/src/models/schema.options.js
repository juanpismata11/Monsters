"use strict"

// opciones comunes de los esquemas:
// - timestamps: createdAt y updatedAt automaticos
// - toJSON: se cambia _id por id y se quita __v
// (los documentos relacionados con populate tambien usan esta transformacion)
const baseSchemaOptions = {
  timestamps: true,
  toJSON: {
    versionKey: false,
    transform(doc, ret){
      ret.id = ret._id.toString()
      delete ret._id
      return ret
    }
  }
}

module.exports = { baseSchemaOptions }
