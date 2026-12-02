"use strict"

const AppError = require("../utils/appError")

// 404 para cualquier ruta que no exista
function notFoundHandler(req, res, next){
  next(
    new AppError(
      404,
      `No existe la ruta ${req.method} ${req.originalUrl}.`
    )
  )
}

function logErrors(err, req, res, next){
  // los errores esperados (400, 401, 404...) solo se resumen en una linea
  const normalized = normalizeError(err)

  if(normalized.statusCode < 500){
    if(process.env.NODE_ENV === "test") return next(err)
    console.warn(`[${normalized.statusCode}] ${req.method} ${req.originalUrl} -> ${normalized.message}`)
    return next(err)
  }

  console.error("---------- ERROR ----------")
  console.error("Fecha:", new Date().toISOString())
  console.error("Metodo:", req.method)
  console.error("Ruta:", req.originalUrl)
  console.error("Mensaje:", err.message)

  if(err.stack){
    console.error(err.stack)
  }

  console.error("----------------------------\n")

  next(err)
}

// convierte errores de Express, Mongoose y MongoDB en AppError con el codigo HTTP correcto
function normalizeError(err){
  if(err instanceof AppError){
    return err
  }

  // JSON mal formado en el body
  if(err instanceof SyntaxError && err.status === 400 && "body" in err){
    return new AppError(400, "El cuerpo del JSON tiene un error de sintaxis")
  }

  // body demasiado grande (express.json limit)
  if(err.type === "entity.too.large"){
    return new AppError(400, "El cuerpo de la peticion es demasiado grande")
  }

  // validaciones de los esquemas de Mongoose
  if(err.name === "ValidationError"){
    const details = Object.values(err.errors).map((e) => e.message)
    return new AppError(400, "La informacion enviada no es valida", details)
  }

  // un ObjectId u otro valor que no se pudo convertir
  if(err.name === "CastError"){
    return new AppError(400, `El valor "${err.value}" no es valido para el campo ${err.path}`)
  }

  // indice unico duplicado
  if(err.code === 11000){
    const field = Object.keys(err.keyValue || {})[0] || "campo"
    return new AppError(400, `Ya existe un registro con ese ${field}`)
  }

  // el indice 2dsphere rechaza poligonos que se cruzan a si mismos
  if(err.code === 16755 || /extract geo keys/i.test(err.message || "")){
    return new AppError(400, "La geometria no es valida: revisa que los lados del poligono no se crucen")
  }

  return new AppError(500, "Ocurrio un error interno en el servidor")
}

function errorHandler(err, req, res, next){
  if(res.headersSent){
    return next(err)
  }

  const appError = normalizeError(err)
  const statusCode = appError.statusCode || 500

  res.status(statusCode).json({
    error: {
      status: statusCode,
      message: statusCode === 500 ? "Ocurrio un error interno en el servidor" : appError.message,
      details: appError.details || null,
      path: req.originalUrl,
      timestamp: new Date().toISOString()
    }
  })
}

module.exports = { notFoundHandler, logErrors, errorHandler, normalizeError }
