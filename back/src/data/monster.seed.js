"use strict";

// Kaijus de Godzilla, Neon Genesis Evangelion y Pacific Rim "avistados" en Leon, Gto.
// - coordenadas en formato GeoJSON: [longitud, latitud]
// - "categoria" y "createdBy" se resuelven a ObjectId en seed.js
// - "movimiento": patron (oceano | patrulla | deambular) y velocidad en km/h; seed.js calcula
//   la ruta por calles con OSRM. Sin "movimiento" el monstruo queda estatico
// - "imagen" es una URL publica (Wikimedia Commons / wikis de Fandom). El frontend la pide
//   sin referer porque Fandom bloquea las imagenes enlazadas desde otros sitios.
const WIKIMEDIA = "https://upload.wikimedia.org/wikipedia/commons/thumb"
const fandom = (wiki, file, cb) =>
  `https://static.wikia.nocookie.net/${wiki}/images/${file}/revision/latest/scale-to-width-down/400?cb=${cb}`

const monsters = [
  // ---------- Godzilla (Toho) ----------
  {
    name: "Godzilla",
    especie: "Godzillasaurus",
    descripcion: "Rey de los monstruos. Reptil colosal que libera un aliento atómico; emergió cerca de la Plaza Principal.",
    nivelAmenaza: 5,
    categoria: "Titán",
    imagen: `${WIKIMEDIA}/9/99/Godzilla_%281954%29_%28cropped%29.jpg/330px-Godzilla_%281954%29_%28cropped%29.jpg`,
    createdBy: "profesor@monstruos.com",
    movimiento: { patron: "oceano", velocidad: 40 },
    location: { type: "Point", coordinates: [-101.6825, 21.1230] }
  },
  {
    name: "King Ghidorah",
    especie: "Dragón de tres cabezas",
    descripcion: "Dragón dorado de origen extraterrestre. Sus rayos de gravedad derribaron antenas en el norte de la ciudad.",
    nivelAmenaza: 5,
    categoria: "Titán",
    imagen: `${WIKIMEDIA}/d/d1/GT3HM_-_King_Ghidorah_on_the_rampage_%28cropped%29.jpg/330px-GT3HM_-_King_Ghidorah_on_the_rampage_%28cropped%29.jpg`,
    createdBy: "juan@correo.com",
    movimiento: { patron: "deambular", velocidad: 25 },
    location: { type: "Point", coordinates: [-101.6990, 21.1450] }
  },
  {
    name: "Mothra",
    especie: "Lepidóptero colosal",
    descripcion: "Polilla gigante y protectora. Su polvo de escamas iluminó el cielo del oriente durante la noche.",
    nivelAmenaza: 3,
    categoria: "Titán",
    imagen: `${WIKIMEDIA}/9/9c/Mosura_trailer_-_Mothra_flying_%28cropped%29.png/330px-Mosura_trailer_-_Mothra_flying_%28cropped%29.png`,
    createdBy: "paulina@correo.com",
    movimiento: { patron: "patrulla", velocidad: 15 },
    location: { type: "Point", coordinates: [-101.6460, 21.1380] }
  },
  {
    name: "Rodan",
    especie: "Pteranodonte radiactivo",
    descripcion: "Reptil volador que rompe la barrera del sonido. Sus pasadas a baja altura dejaron vidrios rotos al poniente.",
    nivelAmenaza: 4,
    categoria: "Titán",
    imagen: `${WIKIMEDIA}/e/e1/Rodan_half_size_flying_model.png/330px-Rodan_half_size_flying_model.png`,
    createdBy: "mariano@correo.com",
    movimiento: { patron: "oceano", velocidad: 300 },
    location: { type: "Point", coordinates: [-101.7150, 21.1600] }
  },
  {
    name: "Mechagodzilla",
    especie: "Bioarma mecánica",
    descripcion: "Réplica robótica de Godzilla con blindaje de aleación espacial. Se detectó en el centro siguiendo al original.",
    nivelAmenaza: 5,
    categoria: "Mecha",
    imagen: fandom("godzilla", "4/41/Godzilla_vs_Mechagodzilla_1974.jpg", "20120329200431"),
    createdBy: "edgar@correo.com",
    movimiento: { patron: "patrulla", velocidad: 40 },
    location: { type: "Point", coordinates: [-101.6800, 21.1210] }
  },

  // ---------- Neon Genesis Evangelion ----------
  {
    name: "Sachiel",
    especie: "Tercer Ángel",
    descripcion: "Primer Ángel en atacar. Lanza estacas de energía desde los brazos y se regenera a través de su núcleo rojo.",
    nivelAmenaza: 3,
    categoria: "Ángel",
    imagen: fandom("evangelion", "3/3c/Sachiel_Front.png", "20220321142328"),
    createdBy: "juan@correo.com",
    location: { type: "Point", coordinates: [-101.6778, 21.1196] }
  },
  {
    name: "Ramiel",
    especie: "Quinto Ángel",
    descripcion: "Octaedro cristalino con un láser de largo alcance y un escudo AT casi impenetrable. Perfora el suelo del Cerro Gordo.",
    nivelAmenaza: 4,
    categoria: "Ángel",
    imagen: fandom("evangelion", "1/16/Ramiel_Front.png", "20220321144011"),
    createdBy: "profesor@monstruos.com",
    location: { type: "Point", coordinates: [-101.6560, 21.1572] }
  },
  {
    name: "Zeruel",
    especie: "Décimo cuarto Ángel",
    descripcion: "El Ángel de la Fuerza. Sus brazos laminados cortan blindaje; avanza por el Malecón del Río.",
    nivelAmenaza: 5,
    categoria: "Ángel",
    imagen: fandom("evangelion", "9/93/Zeruel_Front.png", "20220321135949"),
    createdBy: "frida@correo.com",
    movimiento: { patron: "patrulla", velocidad: 15 },
    location: { type: "Point", coordinates: [-101.6655, 21.1138] }
  },
  {
    name: "Israfel",
    especie: "Séptimo Ángel",
    descripcion: "Se divide en dos cuerpos que solo pueden vencerse con un ataque perfectamente sincronizado.",
    nivelAmenaza: 3,
    categoria: "Ángel",
    imagen: fandom("evangelion", "3/3c/Israfel_First_Form_Front.png", "20220325174016"),
    createdBy: "mariano@correo.com",
    location: { type: "Point", coordinates: [-101.6912, 21.1648] }
  },
  {
    name: "Gaghiel",
    especie: "Sexto Ángel",
    descripcion: "Ángel acuático con forma de pez colosal. El sonar lo ubicó bajo la Presa El Palote.",
    nivelAmenaza: 4,
    categoria: "Ángel",
    imagen: fandom("evangelion", "2/27/Gaghiel.png", "20120210045556"),
    createdBy: "javier@correo.com",
    movimiento: { patron: "oceano", velocidad: 60 },
    location: { type: "Point", coordinates: [-101.6688, 21.1685] }
  },

  // ---------- Pacific Rim ----------
  {
    name: "Knifehead",
    especie: "Kaiju Categoría III",
    descripcion: "Cabeza en forma de cuchilla capaz de partir el casco de un Jaeger. Salió de la Brecha rumbo al poniente.",
    nivelAmenaza: 3,
    categoria: "Kaiju de la Brecha",
    imagen: fandom("pacificrim", "3/39/Knifehead_Profile.jpg", "20130704075405"),
    createdBy: "paulina@correo.com",
    movimiento: { patron: "patrulla", velocidad: 40 },
    location: { type: "Point", coordinates: [-101.7105, 21.1402] }
  },
  {
    name: "Otachi",
    especie: "Kaiju Categoría IV",
    descripcion: "Escupe ácido corrosivo y despliega alas ocultas. Su sangre azul contaminó los arroyos del sur.",
    nivelAmenaza: 4,
    categoria: "Kaiju de la Brecha",
    imagen: fandom("pacificrim", "0/06/Otachi_Concept.jpg", "20140111222557"),
    createdBy: "edgar@correo.com",
    movimiento: { patron: "deambular", velocidad: 40 },
    location: { type: "Point", coordinates: [-101.6452, 21.1051] }
  },
  {
    name: "Leatherback",
    especie: "Kaiju Categoría IV",
    descripcion: "Gorila acorazado que emite pulsos electromagnéticos; apagó la red eléctrica de toda la zona centro-poniente.",
    nivelAmenaza: 4,
    categoria: "Kaiju de la Brecha",
    imagen: fandom("pacificrim", "2/20/PRLeatherbackConcept800.jpg", "20130718162133"),
    createdBy: "juan@correo.com",
    location: { type: "Point", coordinates: [-101.7020, 21.1205] }
  },
  {
    name: "Slattern",
    especie: "Kaiju Categoría V",
    descripcion: "El primer Categoría V registrado. Cuello extensible y cola con triple punta; lo rodea un perímetro de evacuación.",
    nivelAmenaza: 5,
    categoria: "Kaiju de la Brecha",
    imagen: fandom("pacificrim", "8/84/Pacific_rim_slattern.jpg", "20130911020458"),
    createdBy: "javier@correo.com",
    movimiento: { patron: "oceano", velocidad: 120 },
    location: { type: "Point", coordinates: [-101.6640, 21.1700] }
  },
  {
    name: "Trespasser",
    especie: "Kaiju Categoría III",
    descripcion: "El primer kaiju en cruzar la Brecha. Su rastro de destrucción marcó el inicio de la vigilancia en la ciudad.",
    nivelAmenaza: 3,
    categoria: "Kaiju de la Brecha",
    imagen: fandom("pacificrim", "0/0c/1011364_664891603526367_1455303417_n.jpg", "20130725210308"),
    createdBy: "frida@correo.com",
    location: { type: "Point", coordinates: [-101.6880, 21.1050] }
  }
]

module.exports = monsters
