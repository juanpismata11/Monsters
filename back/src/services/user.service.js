"use strict"

const mongoose = require("mongoose")

const UserModel = require("../models/user.models")
const AppError = require("../utils/appError")

class UserService{
  constructor(){
    this.model = UserModel
  }

  async getAll(){
    const users = await this.model.find().sort({ createdAt: -1 })

    return users.map((user) => this.toPublic(user))
  }

  async getById(id){
    const user = mongoose.isValidObjectId(id)
      ? await this.model.findById(id)
      : null

    if(!user){
      throw new AppError(404, `No se encontro el usuario con el id ${id}`)
    }

    return this.toPublic(user)
  }

  async register({ name, email, password }){
    const normalizedEmail = email.trim().toLowerCase()

    const exists = await this.model.exists({ email: normalizedEmail })

    if(exists){
      throw new AppError(409, "Ya existe un usuario con ese correo")
    }

    try{
      // la contraseña se cifra en el pre("save") del modelo
      const user = await this.model.create({
        name: name.trim(),
        email: normalizedEmail,
        password
      })

      return this.toPublic(user)
    } catch(error){
      throw this.toAppError(error)
    }
  }

  async login({ email, password }){
    const user = await this.model
      .findOne({ email: email.trim().toLowerCase() })
      .select("+password")

    if(!user || !(await user.comparePassword(password))){
      throw new AppError(401, "Correo o contraseña incorrectos")
    }

    return this.toPublic(user)
  }

  async update(id, changes){
    const user = mongoose.isValidObjectId(id)
      ? await this.model.findById(id)
      : null

    if(!user){
      throw new AppError(404, `No se encontro el usuario con el id ${id}`)
    }

    if(changes.name !== undefined){
      user.name = changes.name.trim()
    }

    if(changes.email !== undefined){
      user.email = changes.email.trim().toLowerCase()
    }

    if(changes.password !== undefined){
      user.password = changes.password
    }

    try{
      return this.toPublic(await user.save())
    } catch(error){
      throw this.toAppError(error)
    }
  }

  async delete(id){
    const user = mongoose.isValidObjectId(id)
      ? await this.model.findByIdAndDelete(id)
      : null

    if(!user){
      throw new AppError(404, `No se encontro el usuario con el id ${id}`)
    }

    return this.toPublic(user)
  }

  // ---------- auxiliares ----------

  // nunca regresar la contraseña (ni cifrada) al cliente
  toPublic(user){
    const { password, __v, ...data } = user.toJSON()

    return data
  }

  // convierte errores de mongoose en AppError
  toAppError(error){
    if(error.code === 11000){
      return new AppError(409, "Ya existe un usuario con ese correo")
    }

    if(error.name === "ValidationError"){
      const details = Object.values(error.errors).map((e) => e.message)

      return new AppError(400, "La informacion enviada no es valida", details)
    }

    return error
  }
}

module.exports = UserService
