"use strict"

// reglas para el campo "imagen" de un monstruo. Se aceptan dos formas:
//  1. una URL publica:            https://upload.wikimedia.org/...jpg
//  2. una imagen subida a MongoDB: data:image/jpeg;base64,/9j/4AAQ...
const MAX_URL_LENGTH = 2000
const MAX_DATA_URL_LENGTH = 1_500_000 // ~1.1 MB de imagen real
const DATA_URL_PATTERN = /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/

function validateImagen(value, errors){
  if(typeof value !== "string"){
    errors.push("El campo imagen debe ser texto (una URL o una imagen subida)")
    return
  }

  const imagen = value.trim()

  if(imagen.startsWith("data:")){
    if(imagen.length > MAX_DATA_URL_LENGTH){
      errors.push("La imagen subida es demasiado grande (maximo ~1 MB)")
    } else if(!DATA_URL_PATTERN.test(imagen)){
      errors.push("La imagen subida debe ser PNG, JPG, WEBP o GIF")
    }
    return
  }

  if(imagen.length > MAX_URL_LENGTH){
    errors.push(`La URL de la imagen no debe superar los ${MAX_URL_LENGTH} caracteres`)
    return
  }

  let url
  try{
    url = new URL(imagen)
  } catch {
    url = null
  }

  if(!url || (url.protocol !== "http:" && url.protocol !== "https:")){
    errors.push("La imagen debe ser una URL que empiece con http:// o https://")
  }
}

module.exports = { validateImagen }
