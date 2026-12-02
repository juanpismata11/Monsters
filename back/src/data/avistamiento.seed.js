"use strict";

// monster y cazador se resuelven por nombre en seed.js
const avistamientos = [
  { monster: "Godzilla", cazador: "Ramona Ibarra", fecha: "2026-11-20T22:15:00.000Z", estado: "verificado", notas: "Huellas de 15 m en la Plaza Principal." },
  { monster: "Godzilla", cazador: "Lucía Montoya", fecha: "2026-11-25T03:40:00.000Z", estado: "pendiente", notas: "Lecturas de radiación elevadas." },
  { monster: "Zeruel", cazador: "Diego Salcedo", fecha: "2026-11-18T19:05:00.000Z", estado: "verificado", notas: "Campo de energía visible desde el Arco." },
  { monster: "Tyrant", cazador: "Lucía Montoya", fecha: "2026-11-22T01:30:00.000Z", estado: "pendiente", notas: "Rastro de gabardina en la zona norte." },
  { monster: "Chupacabras de San Juan", cazador: "Tomás Herrera", fecha: "2026-11-10T04:00:00.000Z", estado: "descartado", notas: "Resultó ser un coyote." },
  { monster: "La Llorona del Malecón", cazador: "Diego Salcedo", fecha: "2026-11-28T06:12:00.000Z", estado: "pendiente", notas: "Grabación de audio en revisión." },
  { monster: "Leviatán del Palote", cazador: "Ramona Ibarra", fecha: "2026-11-27T17:45:00.000Z", estado: "verificado", notas: "Sonar confirma una silueta de 22 m." }
]

module.exports = avistamientos
