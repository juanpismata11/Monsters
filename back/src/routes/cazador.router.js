"use strict"

const express = require("express")

const CazadorService = require("../services/cazador.service")
const { validateIdParam } = require("../middlewares/validate")
const {
  validateCreateCazador,
  validateUpdateCazador
} = require("../middlewares/cazador.validator")

const router = express.Router()
const service = new CazadorService()

router.get("/", async (req, res) => {
  const cazadores = await service.getAll()

  res.status(200).json({
    count: cazadores.length,
    data: cazadores
  })
})

router.get("/:id", validateIdParam, async (req, res) => {
  const cazador = await service.getById(req.params.id)

  res.status(200).json({ data: cazador })
})

router.post("/", validateCreateCazador, async (req, res) => {
  const newCazador = await service.create(req.body)

  res.status(201).json({
    message: "Cazador registrado correctamente",
    data: newCazador
  })
})

router.patch("/:id", validateIdParam, validateUpdateCazador, async (req, res) => {
  const updatedCazador = await service.update(req.params.id, req.body)

  res.status(200).json({
    message: "Cazador actualizado correctamente",
    data: updatedCazador
  })
})

router.delete("/:id", validateIdParam, async (req, res) => {
  const deletedCazador = await service.delete(req.params.id)

  res.status(200).json({
    message: "Cazador eliminado correctamente",
    data: { id: deletedCazador.id, name: deletedCazador.name }
  })
})

module.exports = router
