"use strict"

const mongoose = require("mongoose")
const bcrypt = require("bcrypt")

const SALT_ROUNDS = 10

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
  },
  { 
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(doc, ret){
        ret.id = ret._id.toString();
        delete ret._id
        return ret
      }
    }
  }
)

// cifrar contrasenas
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS)
})

// compara contraseña escrita vs hash guardado
userSchema.methods.comparePassword = function (plainPassword) {
  return bcrypt.compare(plainPassword, this.password)
}

const UserModel = mongoose.model("User", userSchema)

module.exports = UserModel
