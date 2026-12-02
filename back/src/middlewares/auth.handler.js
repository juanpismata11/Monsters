"use strict"

const AppError = require("../utils/appError")
const { verifyToken } = require("../utils/jwt")

// protege las rutas internas: exige el header Authorization: Bearer <token>
function requireAuth(req, res, next){
  const header = req.headers.authorization || ""
  const [scheme, token] = header.split(" ")

  if(scheme !== "Bearer" || !token){
    return next(new AppError(401, "Debes iniciar sesion para acceder a este recurso"))
  }

  try{
    const payload = verifyToken(token)

    req.user = { id: payload.sub, name: payload.name, email: payload.email }

    next()
  } catch(error){
    const message = error.name === "TokenExpiredError"
      ? "Tu sesion expiro, inicia sesion de nuevo"
      : "El token de sesion no es valido"

    next(new AppError(401, message))
  }
}

module.exports = { requireAuth }
