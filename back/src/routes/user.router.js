"use strict"

const express = require("express")

const UserService = require("../services/user.service")
const { requireAuth } = require("../middlewares/auth.handler")
const { validateIdParam } = require("../middlewares/validate")
const {
  validateRegisterPayload,
  validateUpdateUser,
  validateLoginPayload
} = require("../middlewares/user.validator")

const router = express.Router()
const service = new UserService()

// ---------- rutas publicas ----------

router.post("/register", validateRegisterPayload, async (req, res) => {
  const newUser = await service.register(req.body)

  res.status(201).json({
    message: "Usuario registrado correctamente",
    data: newUser
  })
})

router.post("/login", validateLoginPayload, async (req, res) => {
  const session = await service.login(req.body)

  res.status(200).json({
    message: "Inicio de sesion correcto",
    data: session
  })
})

// ---------- rutas protegidas ----------

router.use(requireAuth)

router.get("/me", async (req, res) => {
  const user = await service.getProfile(req.user.id)

  res.status(200).json({ data: user })
})

router.get("/", async (req, res) => {
  const users = await service.getAll()

  res.status(200).json({
    count: users.length,
    data: users
  })
})

router.get("/:id", validateIdParam, async (req, res) => {
  const user = await service.getById(req.params.id)

  res.status(200).json({ data: user })
})

router.patch("/:id", validateIdParam, validateUpdateUser, async (req, res) => {
  const updatedUser = await service.update(req.params.id, req.body, req.user.id)

  res.status(200).json({
    message: "Usuario actualizado correctamente",
    data: updatedUser
  })
})

router.delete("/:id", validateIdParam, async (req, res) => {
  const deletedUser = await service.delete(req.params.id, req.user.id)

  res.status(200).json({
    message: "Usuario eliminado correctamente",
    data: { id: deletedUser.id, name: deletedUser.name }
  })
})

module.exports = router
