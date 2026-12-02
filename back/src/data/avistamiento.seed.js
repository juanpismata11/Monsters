"use strict";

// monster y cazador se resuelven por nombre en seed.js
const avistamientos = [
  { monster: "Godzilla", cazador: "Ramona Ibarra", fecha: "2026-11-20T22:15:00.000Z", estado: "verificado", notas: "Huellas de 15 m en la Plaza Principal." },
  { monster: "Godzilla", cazador: "Lucía Montoya", fecha: "2026-11-25T03:40:00.000Z", estado: "pendiente", notas: "Lecturas de radiación elevadas." },
  { monster: "King Ghidorah", cazador: "Ramona Ibarra", fecha: "2026-11-26T05:10:00.000Z", estado: "verificado", notas: "Tres firmas térmicas en formación sobre el norte." },
  { monster: "Mechagodzilla", cazador: "Lucía Montoya", fecha: "2026-11-24T18:30:00.000Z", estado: "pendiente", notas: "Señal de radio cifrada cerca del centro." },
  { monster: "Zeruel", cazador: "Diego Salcedo", fecha: "2026-11-18T19:05:00.000Z", estado: "verificado", notas: "Patrón azul confirmado desde el Arco." },
  { monster: "Ramiel", cazador: "Diego Salcedo", fecha: "2026-11-28T06:12:00.000Z", estado: "pendiente", notas: "Perforación de 40 m en la ladera del cerro." },
  { monster: "Gaghiel", cazador: "Ramona Ibarra", fecha: "2026-11-27T17:45:00.000Z", estado: "verificado", notas: "Sonar confirma una silueta de 40 m en la presa." },
  { monster: "Trespasser", cazador: "Tomás Herrera", fecha: "2026-11-10T04:00:00.000Z", estado: "descartado", notas: "La firma correspondía a un deslave." }
]

module.exports = avistamientos
