"use strict"

const express = require("express")

const { requireAuth } = require("../middlewares/auth.handler")

const userRouter = require("./user.router")
const monsterRouter = require("./monster.router")
const zonaRouter = require("./zona.router")
const categoriaRouter = require("./categoria.router")
const cazadorRouter = require("./cazador.router")
const avistamientoRouter = require("./avistamiento.router")

function routerApi(app){
  const apiRouter = express.Router()

  app.use("/api", apiRouter)

  // users tiene rutas publicas (register y login); protege las demas por dentro
  apiRouter.use("/users", userRouter)

  // todas estas rutas requieren sesion (token JWT)
  apiRouter.use("/monsters", requireAuth, monsterRouter)
  apiRouter.use("/zonas", requireAuth, zonaRouter)
  apiRouter.use("/categorias", requireAuth, categoriaRouter)
  apiRouter.use("/cazadores", requireAuth, cazadorRouter)
  apiRouter.use("/avistamientos", requireAuth, avistamientoRouter)
}

module.exports = routerApi
