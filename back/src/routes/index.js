"use strict"

const express = require("express")

const userRouter = require("./user.router")
const monsterRouter = require("./monster.router")

function routerApi(app){
  const apiRouter = express.Router()

  app.use("/api", apiRouter)

  apiRouter.use("/users", userRouter)
  apiRouter.use("/monsters", monsterRouter)
}

module.exports = routerApi
