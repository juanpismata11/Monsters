"use strict"

const UserModel = require("../models/user.models")
const AppError = require("../utils/appError")
const { signToken } = require("../utils/jwt")

class UserService{
  constructor(){
    this.model = UserModel
  }

  async getAll(){
    const users = await this.model.find().sort({ createdAt: -1 })

    return users.map((user) => user.toJSON())
  }

  async getById(id){
    const user = await this.findOrFail(id)

    return user.toJSON()
  }

  async register({ name, email, password }){
    const normalizedEmail = email.trim().toLowerCase()

    await this.ensureEmailAvailable(normalizedEmail)

    // la contraseña se cifra en el pre("save") del modelo
    const user = await this.model.create({
      name: name.trim(),
      email: normalizedEmail,
      password
    })

    return user.toJSON()
  }

  // regresa el token de sesion y los datos publicos del usuario
  async login({ email, password }){
    const user = await this.model
      .findOne({ email: email.trim().toLowerCase() })
      .select("+password")

    if(!user || !(await user.comparePassword(password))){
      throw new AppError(401, "Correo o contraseña incorrectos")
    }

    const data = user.toJSON()

    return {
      token: signToken(data),
      user: data
    }
  }

  // datos del usuario dueño del token (si ya no existe, la sesion no es valida)
  async getProfile(id){
    const user = await this.model.findById(id)

    if(!user){
      throw new AppError(401, "La sesion ya no es valida, inicia sesion de nuevo")
    }

    return user.toJSON()
  }

  async update(id, changes, currentUserId){
    this.ensureSelf(id, currentUserId)

    const user = await this.findOrFail(id)

    if(changes.name !== undefined){
      user.name = changes.name.trim()
    }

    if(changes.email !== undefined){
      const normalizedEmail = changes.email.trim().toLowerCase()

      if(normalizedEmail !== user.email){
        await this.ensureEmailAvailable(normalizedEmail)
        user.email = normalizedEmail
      }
    }

    if(changes.password !== undefined){
      user.password = changes.password
    }

    return (await user.save()).toJSON()
  }

  async delete(id, currentUserId){
    this.ensureSelf(id, currentUserId)

    const user = await this.model.findByIdAndDelete(id)

    if(!user){
      throw new AppError(404, `No se encontro el usuario con el id ${id}`)
    }

    return user.toJSON()
  }

  // ---------- auxiliares ----------

  async findOrFail(id){
    const user = await this.model.findById(id)

    if(!user){
      throw new AppError(404, `No se encontro el usuario con el id ${id}`)
    }

    return user
  }

  async ensureEmailAvailable(email){
    const exists = await this.model.exists({ email })

    if(exists){
      throw new AppError(400, "Ya existe un usuario registrado con ese correo")
    }
  }

  // un usuario solo puede editar o eliminar su propia cuenta
  ensureSelf(id, currentUserId){
    if(id !== currentUserId){
      throw new AppError(403, "Solo puedes modificar tu propia cuenta")
    }
  }
}

module.exports = UserService
