"use strict";

// poligonos GeoJSON: un anillo cerrado de vertices [longitud, latitud]
const zonas = [
  {
    name: "Cuarentena Centro Histórico",
    descripcion: "Perímetro de evacuación: Godzilla y Mechagodzilla en el centro.",
    nivelRiesgo: 5,
    createdBy: "profesor@monstruos.com",
    geometry: {
      type: "Polygon",
      coordinates: [[
        [-101.6890, 21.1275],
        [-101.6740, 21.1275],
        [-101.6740, 21.1170],
        [-101.6890, 21.1170],
        [-101.6890, 21.1275]
      ]]
    }
  },
  {
    name: "Perímetro Presa El Palote",
    descripcion: "Acceso restringido: Gaghiel y Slattern detectados en la presa.",
    nivelRiesgo: 4,
    createdBy: "javier@correo.com",
    geometry: {
      type: "Polygon",
      coordinates: [[
        [-101.6780, 21.1745],
        [-101.6600, 21.1760],
        [-101.6575, 21.1640],
        [-101.6720, 21.1610],
        [-101.6780, 21.1745]
      ]]
    }
  },
  {
    name: "Vigilancia Malecón",
    descripcion: "Corredor de avance del Ángel Zeruel.",
    nivelRiesgo: 2,
    createdBy: "frida@correo.com",
    geometry: {
      type: "Polygon",
      coordinates: [[
        [-101.6700, 21.1165],
        [-101.6600, 21.1150],
        [-101.6610, 21.1100],
        [-101.6705, 21.1115],
        [-101.6700, 21.1165]
      ]]
    }
  }
]

module.exports = zonas
