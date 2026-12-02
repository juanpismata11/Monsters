"use strict"

require("dotenv").config()

const {
  connectDatabase,
  disconnectDatabase
} = require("../config/database")

const collections = [
  { name: "users", model: require("../models/user.models"), data: require("./user.seed") },
  { name: "monsters", model: require("../models/monster.models"), data: require("./monster.seed") },
]

async function runSeed(){
  try{
    //1 abrir conexion a base de datos
    await connectDatabase()

    for(const { name, model, data } of collections){
      //2 vaciar la coleccion para no duplicar los datos
      await model.deleteMany({})

      //3 quitamos id, createdAt y updatedAt porque los pone mongodb
      const documents = data.map(
        ({ id, createdAt, createAt, updatedAt, ...item }) => item
      )

      //4 usamos create (no insertMany) para que corra el pre("save") y se cifren las contraseñas
      const inserted = await model.create(documents)

      console.log(`${name}: se insertaron ${inserted.length} registros`)
    }
  } catch(error){
    console.error("Error al cargar los datos: ", error.message)
    process.exitCode = 1
  } finally {
    await disconnectDatabase()
  }
}

runSeed()
