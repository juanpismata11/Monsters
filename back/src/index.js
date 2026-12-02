"use strict"

const app = require("./app")
const { connectDatabase, disconnectDatabase } = require("./config/database")
const { getSecret } = require("./utils/jwt")
const { startMovementTicker } = require("./services/movement.service")

const PORT = Number(process.env.PORT) || 3000

async function startServer() {
  try{
    //0. sin JWT_SECRET no se pueden firmar los tokens de sesion
    getSecret()

    //1. primero la bd
    await connectDatabase()

    //2. los monstruos con patron de movimiento avanzan solos (la posicion se guarda cada 15 s)
    const stopMovement = startMovementTicker()

    //3. solo si se conecto, levantamos el servidor
    const server = app.listen(PORT, () => {
      console.log("")
      console.log("============================")
      console.log("API DE MONSTRUOS")
      console.log("============================")
      console.log(`Servidor http://localhost:${PORT}`)
      console.log(`Servidor http://localhost:${PORT}/api/health`)
      console.log("============================")
      console.log("")
    })

    //cierre controlado, cuando el servidor lo quiera y corta conexion con la db
    function shutdown(signal){
      console.log(`\n se recibio la ${signal}. Cerrando servidor`)

      stopMovement()
      server.close( async () => {
        await disconnectDatabase()
        console.log("Servidor cerrado correctamente")
        process.exit(0)
      })
    }

    process.on("SIGINT", () => shutdown("SIGINT"))
    process.on("SIGTERM", () => shutdown("SIGTERM"))

  } catch(error){
    console.error("No se pudo iniciar el servidor:", error.message)
    process.exit(1)
  }
}



startServer()

