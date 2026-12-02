"use strict"

require('dotenv').config({ quiet: true })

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



// el mismo servidor sirve el frontend: su propio origen siempre se permite
function isSameOrigin(origin, req){
  try{
    return new URL(origin).host === req.get("host")
  } catch {
    return false
  }
}

app.use(cors((req, callback) => {
  const origin = req.get("origin")

  //postman, rest client y curl no siempre envian origin
  if(!origin || isSameOrigin(origin, req)){
    return callback(null, { origin: true })
  }

  //si no se configuraron origenes, se permite todo (en desarrollo)
  if(allowedOrigins.length === 0 || allowedOrigins.includes(origin)){
    return callback(null, { origin: true })
  }

  return callback(
    new AppError(403, `El origen ${origin} no esta permitido en cors`)
  )
}))


//procesar JSON (maximo 100kb por peticion)
// 2mb: deja pasar la imagen de un monstruo subida como data URL (el front la comprime antes)
app.use(express.json({limit: "2mb"}))

// log de cada peticion (se omite al correr las pruebas)
app.use((req, res, next) => {
  if(process.env.NODE_ENV === "test") return next()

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
      health: "GET /api/health",
      register: "POST /api/users/register",
      login: "POST /api/users/login",
      perfil: "GET /api/users/me (token)",
      monsters: "/api/monsters?search=&category=&nivelAmenaza=&zona= (token)",
      geojson: "/api/monsters/geojson?search=&category=&nivelAmenaza=&zona= (token)",
      near: "/api/monsters/near?lng=&lat=&maxDistance= (token)",
      zonas: "/api/zonas (token)",
      categorias: "/api/categorias (token)",
      cazadores: "/api/cazadores (token)",
      avistamientos: "/api/avistamientos?estado=&monster=&cazador= (token)"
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