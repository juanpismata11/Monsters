"use strict";

// coordenadas en formato GeoJSON: [longitud, latitud] (alrededor de Leon, Gto.)
// "categoria" y "createdBy" se resuelven a ObjectId en seed.js
const monsters = [
  {
    name: "Godzilla",
    especie: "Godzillasaurus",
    descripcion: "Reptil colosal que emite radiacion. Fue visto cruzando el centro historico.",
    nivelAmenaza: 5,
    categoria: "Kaiju",
    createdBy: "profesor@monstruos.com",
    location: { type: "Point", coordinates: [-101.6825, 21.1230] }
  },
  {
    name: "Zeruel",
    especie: "Ángel",
    descripcion: "Décimo cuarto ángel en la serie Neon Genesis Evangelion. Su nombre significa Brazo de Dios y simboliza al Ángel de la Fuerza.",
    nivelAmenaza: 4,
    categoria: "Ángel",
    createdBy: "juan@correo.com",
    location: { type: "Point", coordinates: [-101.6778, 21.1196] }
  },
  {
    name: "Tyrant",
    especie: "T-103",
    descripcion: "Arma biológica diseñada para eliminar testigos y recuperar muestras de un virus experimental.",
    nivelAmenaza: 3,
    categoria: "Bioarma",
    createdBy: "mariano@correo.com",
    location: { type: "Point", coordinates: [-101.6912, 21.1648] }
  },
  {
    name: "Chupacabras de San Juan",
    especie: "Chupacabras",
    descripcion: "Criatura nocturna que ataca ganado en las orillas de la ciudad.",
    nivelAmenaza: 2,
    categoria: "Críptido",
    createdBy: "paulina@correo.com",
    location: { type: "Point", coordinates: [-101.7105, 21.1402] }
  },
  {
    name: "La Llorona del Malecón",
    especie: "Aparición",
    descripcion: "Lamento escuchado de madrugada a lo largo del Malecón del Río.",
    nivelAmenaza: 2,
    categoria: "Espectro",
    createdBy: "frida@correo.com",
    location: { type: "Point", coordinates: [-101.6655, 21.1138] }
  },
  {
    name: "Leviatán del Palote",
    especie: "Serpiente marina",
    descripcion: "Sombra de más de 20 metros detectada por sonar en la Presa El Palote.",
    nivelAmenaza: 4,
    categoria: "Acuático",
    createdBy: "javier@correo.com",
    location: { type: "Point", coordinates: [-101.6688, 21.1685] }
  },
  {
    name: "Hydra-7",
    especie: "Quimera experimental",
    descripcion: "Organismo con múltiples cabezas escapado de un laboratorio clandestino.",
    nivelAmenaza: 3,
    categoria: "Bioarma",
    createdBy: "edgar@correo.com",
    location: { type: "Point", coordinates: [-101.6452, 21.1051] }
  },
  {
    name: "Nahual del Cerro Gordo",
    especie: "Nahual",
    descripcion: "Figura que cambia de forma entre lobo y humano en los senderos del cerro.",
    nivelAmenaza: 1,
    categoria: "Críptido",
    createdBy: "profesor@monstruos.com",
    location: { type: "Point", coordinates: [-101.6560, 21.1572] }
  },
  {
    name: "Titán de Piedra",
    especie: "Golem",
    descripcion: "Estructura rocosa que se desplazó dos cuadras durante la noche.",
    nivelAmenaza: 4,
    categoria: "Kaiju",
    createdBy: "juan@correo.com",
    location: { type: "Point", coordinates: [-101.6990, 21.1205] }
  },
  {
    name: "Eco del Templo Expiatorio",
    especie: "Poltergeist",
    descripcion: "Objetos que se mueven solos y luces que parpadean en el templo.",
    nivelAmenaza: 1,
    categoria: "Espectro",
    createdBy: "paulina@correo.com",
    location: { type: "Point", coordinates: [-101.6795, 21.1260] }
  }
]

module.exports = monsters
