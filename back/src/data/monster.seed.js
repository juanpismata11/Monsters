"use strict";

// coordenadas en formato GeoJSON: [longitud, latitud] (alrededor de Leon, Gto.)
const monsters = [
  {
    name: "Godzilla",
    especie: "Godzillasaurus",
    descripcion: "Creo que es un cocodrillo gigante",
    nivelAmenaza: 7,
    location: { type: "Point", coordinates: [-101.6825, 21.1230] }
  },
  {
    name: "Zeruel",
    especie: "Angel",
    descripcion: "Décimo cuarto ángel en la serie Neon Genesis Evangelion. Su nombre significa Brazo de Dios y simboliza al Ángel de la Fuerza.",
    nivelAmenaza: 4,
    location: { type: "Point", coordinates: [-101.6778, 21.1196] }
  },
  {
    name: "Tyrant",
    especie: "T-103",
    descripcion: "Arma biológica de Umbrella diseñada para eliminar testigos y recuperar muestras del Virus-G en la Comisaría de Raccoon City",
    nivelAmenaza: 3,
    location: { type: "Point", coordinates: [-101.6912, 21.1648] }
  },

]

module.exports = monsters
