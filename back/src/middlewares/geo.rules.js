"use strict"

// Reglas para validar geometrias GeoJSON. Siempre en orden [longitud, latitud].

function checkPosition(position, errors, prefix = "Las coordenadas"){
  if(
    !Array.isArray(position) ||
    position.length !== 2 ||
    !position.every((c) => typeof c === "number" && Number.isFinite(c))
  ){
    errors.push(`${prefix} deben ser un arreglo de dos numeros [longitud, latitud]`)
    return false
  }

  const [lng, lat] = position

  if(lng < -180 || lng > 180){
    errors.push(`${prefix}: la longitud debe estar entre -180 y 180`)
    return false
  }

  if(lat < -90 || lat > 90){
    errors.push(`${prefix}: la latitud debe estar entre -90 y 90`)
    return false
  }

  return true
}

// { type: "Point", coordinates: [lng, lat] }
function validatePoint(location, errors){
  if(typeof location !== "object" || location === null || Array.isArray(location)){
    errors.push("La ubicacion debe ser un objeto GeoJSON { type: 'Point', coordinates: [lng, lat] }")
    return
  }

  if(location.type !== "Point"){
    errors.push("El tipo de la ubicacion debe ser 'Point'")
  }

  checkPosition(location.coordinates, errors)
}

// { type: "Polygon", coordinates: [ [ [lng, lat], ..., [lng, lat] ] ] }
// cada anillo necesita al menos 4 posiciones y debe estar cerrado (la primera igual a la ultima)
function validatePolygon(geometry, errors){
  if(typeof geometry !== "object" || geometry === null || Array.isArray(geometry)){
    errors.push("La geometria debe ser un objeto GeoJSON { type: 'Polygon', coordinates: [[[lng, lat], ...]] }")
    return
  }

  if(geometry.type !== "Polygon"){
    errors.push("El tipo de la geometria debe ser 'Polygon'")
  }

  const rings = geometry.coordinates

  if(!Array.isArray(rings) || rings.length === 0){
    errors.push("El poligono debe tener al menos un anillo de coordenadas")
    return
  }

  rings.forEach((ring, index) => {
    const name = `El anillo ${index + 1}`

    if(!Array.isArray(ring) || ring.length < 4){
      errors.push(`${name} debe tener al menos 4 posiciones (3 vertices + el cierre)`)
      return
    }

    const valid = ring.every((position) => checkPosition(position, errors, `${name}`))

    if(!valid) return

    const first = ring[0]
    const last = ring[ring.length - 1]

    if(first[0] !== last[0] || first[1] !== last[1]){
      errors.push(`${name} debe estar cerrado: la primera y la ultima posicion deben ser iguales`)
    }
  })
}

module.exports = { validatePoint, validatePolygon }
