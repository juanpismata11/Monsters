"use strict"

const express = require("express")

const ZonaService = require("../services/zona.service")
const { validateIdParam } = require("../middlewares/validate")
const { validateCreateZona, validateUpdateZona } = require("../middlewares/zona.validator")

const router = express.Router()
const service = new ZonaService()

router.get("/", async (req, res) => {
  const zonas = await service.getAll()

  res.status(200).json({
    count: zonas.length,
    data: zonas
  })
})

router.get("/:id", validateIdParam, async (req, res) => {
  const zona = await service.getById(req.params.id)

  res.status(200).json({ data: zona })
})

router.post("/", validateCreateZona, async (req, res) => {
  const newZona = await service.create(req.body, req.user.id)

  res.status(201).json({
    message: "Zona registrada correctamente",
    data: newZona
  })
})

router.patch("/:id", validateIdParam, validateUpdateZona, async (req, res) => {
  const updatedZona = await service.update(req.params.id, req.body)

  res.status(200).json({
    message: "Zona actualizada correctamente",
    data: updatedZona
  })
})

router.delete("/:id", validateIdParam, async (req, res) => {
  const deletedZona = await service.delete(req.params.id)

  res.status(200).json({
    message: "Zona eliminada correctamente",
    data: { id: deletedZona.id, name: deletedZona.name }
  })
})

module.exports = router
