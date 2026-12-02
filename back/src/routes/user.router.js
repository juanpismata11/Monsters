"use strict"

const express = require("express")

const UserService = require("../services/user.service")

const {
  validateUserPayload,
  validateRegisterPayload,
  validateLoginPayload
} = require("../middlewares/user.validator")

const router = express.Router()
const service = new UserService()

router.get("/", async (req, res) => {
  const users = await service.getAll()

  res.status(200).json({
    count: users.length,
    data: users
  })
})

router.post("/register", validateRegisterPayload, async (req, res) => {
  const newUser = await service.register(req.body)

  res.status(201).json({
    message: "Usuario registrado correctamente",
    data: newUser
  })
})

router.post("/login", validateLoginPayload, async (req, res) => {
  const user = await service.login(req.body)

  res.status(200).json({
    message: "Inicio de sesion correcto",
    data: user
  })
})

router.get("/:id", async (req, res) => {
  const user = await service.getById(req.params.id)

  res.status(200).json({ data: user })
})

router.patch("/:id", validateUserPayload({ partial: true }), async (req, res) => {
  const { id } = req.params
  const updatedUser = await service.update(id, req.body)

  res.status(200).json({
    message: "Usuario actualizado correctamente",
    data: updatedUser
  })
})

router.delete("/:id", async (req, res) => {
  const { id } = req.params
  const deletedUser = await service.delete(id)

  res.status(200).json({
    message: "Usuario eliminado correctamente",
    data: {
      id: deletedUser._id,
      name: deletedUser.name
    }
  })
})

module.exports = router
