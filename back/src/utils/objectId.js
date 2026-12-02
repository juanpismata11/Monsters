"use strict"

// un ObjectId de MongoDB son 24 caracteres hexadecimales
// (mongoose.isValidObjectId acepta cualquier texto de 12 caracteres, por eso usamos regex)
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i

function isObjectId(value){
  return typeof value === "string" && OBJECT_ID_REGEX.test(value)
}

module.exports = { isObjectId }
