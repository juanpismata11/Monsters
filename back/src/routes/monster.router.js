"use strict"

const express = require("express")

const MonsterService = require("../services/monster.service")

const {
  validateCreateMonster,
  validateUpdateMonster,
  validateNearQuery
} = require("../middlewares/monster.validator")

const router = express.Router()
const service = new MonsterService()

router.get("/", async (req, res) => {
  const monsters = await service.getAll(req.query)

  res.status(200).json({
    count: monsters.length,
    data: monsters
  })
})

router.get("/geojson", async (req, res) => {
  const collection = await service.getGeoJSON(req.query)

  res.status(200).json(collection)
})

router.get("/categories", async (req, res) => {
  const categories = await service.getCategories()

  res.status(200).json({
    count: categories.length,
    data: categories
  })
})

router.get("/near", validateNearQuery, async (req, res) => {
  const monsters = await service.getNear(req.query)

  res.status(200).json({
    count: monsters.length,
    data: monsters
  })
})

router.get("/:id", async (req, res) => {
  const monster = await service.getById(req.params.id)

  res.status(200).json({ data: monster })
})

router.post("/", validateCreateMonster, async (req, res) => {
  const newMonster = await service.create(req.body)

  res.status(201).json({
    message: "Monstruo registrado correctamente",
    data: newMonster
  })
})

router.patch("/:id", validateUpdateMonster, async (req, res) => {
  const updatedMonster = await service.update(req.params.id, req.body)

  res.status(200).json({
    message: "Monstruo actualizado correctamente",
    data: updatedMonster
  })
})

router.delete("/:id", async (req, res) => {
  const deletedMonster = await service.delete(req.params.id)

  res.status(200).json({
    message: "Monstruo eliminado correctamente",
    data: {
      id: deletedMonster.id,
      name: deletedMonster.name
    }
  })
})

module.exports = router
