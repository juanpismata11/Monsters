"use strict"

require("dotenv").config({ quiet: true })

const { connectDatabase, disconnectDatabase } = require("../config/database")

const UserModel = require("../models/user.models")
const CategoriaModel = require("../models/categoria.models")
const MonsterModel = require("../models/monster.models")
const ZonaModel = require("../models/zona.models")
const CazadorModel = require("../models/cazador.models")
const AvistamientoModel = require("../models/avistamiento.models")

const users = require("./user.seed")
const categorias = require("./categoria.seed")
const monsters = require("./monster.seed")
const zonas = require("./zona.seed")
const cazadores = require("./cazador.seed")
const avistamientos = require("./avistamiento.seed")
const { buildMovimiento, advanceAll } = require("../services/movement.service")

// convierte un arreglo de documentos en un mapa  clave -> ObjectId
function indexBy(documents, key){
  return new Map(documents.map((doc) => [doc[key], doc._id]))
}

function lookup(map, key, entity){
  const id = map.get(key)

  if(!id){
    throw new Error(`No existe ${entity} "${key}" en los datos de prueba`)
  }

  return id
}

async function runSeed(){
  try{
    // 1. abrir la conexion
    await connectDatabase()

    // 2. vaciar las colecciones para no duplicar los datos
    await Promise.all([
      AvistamientoModel.deleteMany({}),
      MonsterModel.deleteMany({}),
      ZonaModel.deleteMany({}),
      CazadorModel.deleteMany({}),
      CategoriaModel.deleteMany({}),
      UserModel.deleteMany({})
    ])

    // 3. asegurar los indices (unique y 2dsphere) antes de insertar
    await Promise.all([
      UserModel.syncIndexes(),
      CategoriaModel.syncIndexes(),
      MonsterModel.syncIndexes(),
      ZonaModel.syncIndexes()
    ])

    // 4. usuarios: create (no insertMany) para que corra el pre("save") y se cifren las contraseñas
    const userDocs = await UserModel.create(users)
    const userIds = indexBy(userDocs, "email")
    console.log(`users: ${userDocs.length}`)

    const categoriaDocs = await CategoriaModel.create(categorias)
    const categoriaIds = indexBy(categoriaDocs, "name")
    console.log(`categorias: ${categoriaDocs.length}`)

    // 5. las referencias se escriben por nombre en los archivos y aqui se cambian por ObjectId
    //    las rutas se piden una por una (con una pausa) para no saturar el servidor de OSRM.
    //    Cada monstruo "salio" hace 2-15 min, asi que ya va a medio camino
    const monsterData = []
    for(const monster of monsters){
      const inicio = new Date(Date.now() - (2 + Math.random() * 13) * 60_000)
      const movimiento = await buildMovimiento(monster.movimiento, monster.location.coordinates, inicio)
      if(monster.movimiento) await new Promise((resolve) => setTimeout(resolve, 300))

      monsterData.push({
        ...monster,
        movimiento,
        categoria: lookup(categoriaIds, monster.categoria, "la categoria"),
        createdBy: lookup(userIds, monster.createdBy, "el usuario")
      })
    }

    const monsterDocs = await MonsterModel.create(monsterData)
    await advanceAll() // posicion actual de los que ya iban en camino
    const enMovimiento = monsterDocs.filter((m) => m.movimiento.patron !== "estatico")
    const porCalles = enMovimiento.filter((m) => m.movimiento.viaCalles).length
    const monsterIds = indexBy(monsterDocs, "name")
    console.log(`monsters: ${monsterDocs.length} (${enMovimiento.length} en movimiento, ${porCalles} con ruta por calles)`)

    const zonaDocs = await ZonaModel.create(
      zonas.map((zona) => ({
        ...zona,
        createdBy: lookup(userIds, zona.createdBy, "el usuario")
      }))
    )
    console.log(`zonas: ${zonaDocs.length}`)

    const cazadorDocs = await CazadorModel.create(cazadores)
    const cazadorIds = indexBy(cazadorDocs, "name")
    console.log(`cazadores: ${cazadorDocs.length}`)

    const profesorId = userIds.get(users[0].email)
    const avistamientoDocs = await AvistamientoModel.create(
      avistamientos.map((avistamiento) => ({
        ...avistamiento,
        monster: lookup(monsterIds, avistamiento.monster, "el monstruo"),
        cazador: lookup(cazadorIds, avistamiento.cazador, "el cazador"),
        createdBy: profesorId
      }))
    )
    console.log(`avistamientos: ${avistamientoDocs.length}`)

    console.log(`\nUsuario de prueba: ${users[0].email} / ${users[0].password}`)
  } catch(error){
    console.error("Error al cargar los datos: ", error.message)
    process.exitCode = 1
  } finally {
    await disconnectDatabase()
  }
}

runSeed()
