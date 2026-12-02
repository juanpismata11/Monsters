"use strict"

const express = require("express")

const CategoriaService = require("../services/categoria.service")
const { validateIdParam } = require("../middlewares/validate")
const {
  validateCreateCategoria,
  validateUpdateCategoria
} = require("../middlewares/categoria.validator")

const router = express.Router()
const service = new CategoriaService()

router.get("/", async (req, res) => {
  const categorias = await service.getAll()

  res.status(200).json({
    count: categorias.length,
    data: categorias
  })
})

router.get("/:id", validateIdParam, async (req, res) => {
  const categoria = await service.getById(req.params.id)

  res.status(200).json({ data: categoria })
})

router.post("/", validateCreateCategoria, async (req, res) => {
  const newCategoria = await service.create(req.body)

  res.status(201).json({
    message: "Categoria registrada correctamente",
    data: newCategoria
  })
})

router.patch("/:id", validateIdParam, validateUpdateCategoria, async (req, res) => {
  const updatedCategoria = await service.update(req.params.id, req.body)

  res.status(200).json({
    message: "Categoria actualizada correctamente",
    data: updatedCategoria
  })
})

router.delete("/:id", validateIdParam, async (req, res) => {
  const deletedCategoria = await service.delete(req.params.id)

  res.status(200).json({
    message: "Categoria eliminada correctamente",
    data: { id: deletedCategoria.id, name: deletedCategoria.name }
  })
})

module.exports = router
