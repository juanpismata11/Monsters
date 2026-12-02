"use strict"

const jwt = require("jsonwebtoken")

const EXPIRES_IN = process.env.JWT_EXPIRES_IN || "8h"

function getSecret(){
  const secret = process.env.JWT_SECRET

  if(!secret){
    throw new Error("Falta la variable JWT_SECRET en el archivo .env")
  }

  return secret
}

// el token guarda el id del usuario (sub) y su nombre para mostrarlo en el front
function signToken(user){
  return jwt.sign(
    { sub: user.id, name: user.name, email: user.email },
    getSecret(),
    { expiresIn: EXPIRES_IN }
  )
}

// lanza un error si el token no es valido o ya expiro
function verifyToken(token){
  return jwt.verify(token, getSecret())
}

module.exports = { signToken, verifyToken, getSecret }
