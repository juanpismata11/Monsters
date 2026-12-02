"use strict"

require('dotenv').config()

const path = require("path")
const fs = require("fs")
const express = require("express")
const cors = require("cors")

const routerApi = require('./routes')

const {
  notFoundHandler,
  logErrors,
  errorHandler
} = require("./middlewares/error.handler.js")
const AppError = require('./utils/appError.js')

const app = express()


const allowedOrigins = (process.env.FRONTEND_ORIGINS || '')
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)



app.use(cors({
  origin(origin, callback){
    //postamn, rest client y curl no siempre envian origin
    if(!origin){
      return callback(null, true)
    }

    //si no se configuraron origenes, se permite todo (en desarrollo)
    if(allowedOrigins.length === 0 ){
      return callback(null, true)
    }

    if(allowedOrigins.includes(origin)){
      return callback(null, true)
    }

    return callback(
      new AppError(403, `El origen ${origin} no esta permitido en cors`)
    )
  }
}))


//procesar JSON (maximo 100kb por peticion)
app.use(express.json({limit: "100kb"}))

app.use((req, res, next) => {
  const startTime = Date.now()
  
  res.on("finish", () => {
    const duration = Date.now() - startTime

    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`)
  })

  next();
})

app.get('/api', (req, res) => {
  res.status(200).json({
    name: "API de monstruos",
    version: "1.0.0",
    endpoints: {
      health: "/api/health",
      users: "/api/users",
      monsters: "/api/monsters?search=&category=&nivelAmenaza=",
      categories: "/api/monsters/categories",
      geojson: "/api/monsters/geojson?search=&category=&nivelAmenaza=",
      near: "/api/monsters/near?lng=&lat=&maxDistance="
    }
  })
})

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    message: "El servidor funciona correctamente",
    timestamp: new Date().toISOString()
  })
})

routerApi(app)

// ---------- frontend (build de Vite en front/dist) ----------
const FRONT_DIST = path.join(__dirname, "..", "..", "front", "dist")
const FRONT_INDEX = path.join(FRONT_DIST, "index.html")

app.use(express.static(FRONT_DIST))

// cualquier GET que no sea de la API regresa el index.html del frontend
app.use((req, res, next) => {
  if(req.method !== "GET" || req.path.startsWith("/api")){
    return next()
  }

  if(!fs.existsSync(FRONT_INDEX)){
    return next(
      new AppError(404, "El frontend no esta compilado. Ejecuta: npm run build:front")
    )
  }

  res.sendFile(FRONT_INDEX)
})

app.use(notFoundHandler)
app.use(logErrors)
app.use(errorHandler)

module.exports = app