"use strict"

const mongoose = require("mongoose")
const bcrypt = require("bcrypt")
const { baseSchemaOptions } = require("./schema.options")

const SALT_ROUNDS = 10

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "El nombre es obligatorio"],
      trim: true,
      maxlength: 80
    },
    email: {
      type: String,
      required: [true, "El correo es obligatorio"],
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: [true, "La contraseña es obligatoria"],
      minlength: 6,
      select: false // nunca se regresa en las consultas a menos que se pida con +password
    }
  },
  {
    ...baseSchemaOptions,
    toJSON: {
      versionKey: false,
      transform(doc, ret){
        ret.id = ret._id.toString()
        delete ret._id
        delete ret.password // nunca enviar la contraseña (ni cifrada) al cliente
        return ret
      }
    }
  }
)

// cifrar la contraseña antes de guardar (solo si cambio)
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS)
})

// compara la contraseña escrita contra el hash guardado
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password)
}

const UserModel = mongoose.model("User", userSchema)

module.exports = UserModel
