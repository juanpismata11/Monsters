"use strict"

const express = require("express")

const AvistamientoService = require("../services/avistamiento.service")
const { validateIdParam } = require("../middlewares/validate")
const {
  validateCreateAvistamiento,
  validateUpdateAvistamiento,
  validateAvistamientoQuery
} = require("../middlewares/avistamiento.validator")

const router = express.Router()
const service = new AvistamientoService()

// GET /api/avistamientos?estado=&monster=&cazador=
router.get("/", validateAvistamientoQuery, async (req, res) => {
  const avistamientos = await service.getAll(req.query)

  res.status(200).json({
    count: avistamientos.length,
    data: avistamientos
  })
})

router.get("/:id", validateIdParam, async (req, res) => {
  const avistamiento = await service.getById(req.params.id)

  res.status(200).json({ data: avistamiento })
})

router.post("/", validateCreateAvistamiento, async (req, res) => {
  const newAvistamiento = await service.create(req.body, req.user.id)

  res.status(201).json({
    message: "Avistamiento registrado correctamente",
    data: newAvistamiento
  })
})

router.patch("/:id", validateIdParam, validateUpdateAvistamiento, async (req, res) => {
  const updatedAvistamiento = await service.update(req.params.id, req.body)

  res.status(200).json({
    message: "Avistamiento actualizado correctamente",
    data: updatedAvistamiento
  })
})

router.delete("/:id", validateIdParam, async (req, res) => {
  const deletedAvistamiento = await service.delete(req.params.id)

  res.status(200).json({
    message: "Avistamiento eliminado correctamente",
    data: { id: deletedAvistamiento.id }
  })
})

module.exports = router
