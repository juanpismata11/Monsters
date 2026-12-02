"use strict"

const express = require("express")

const MonsterService = require("../services/monster.service")
const { validateIdParam } = require("../middlewares/validate")
const {
  validateCreateMonster,
  validateUpdateMonster,
  validateMonsterQuery,
  validateNearQuery
} = require("../middlewares/monster.validator")

const router = express.Router()
const service = new MonsterService()

// GET /api/monsters?search=&category=&nivelAmenaza=&zona=
router.get("/", validateMonsterQuery, async (req, res) => {
  const monsters = await service.getAll(req.query)

  res.status(200).json({
    count: monsters.length,
    data: monsters
  })
})

// misma busqueda pero en formato GeoJSON FeatureCollection (para el mapa)
router.get("/geojson", validateMonsterQuery, async (req, res) => {
  const collection = await service.getGeoJSON(req.query)

  res.status(200).json(collection)
})

router.get("/near", validateNearQuery, async (req, res) => {
  const monsters = await service.getNear(req.query)

  res.status(200).json({
    count: monsters.length,
    data: monsters
  })
})

router.get("/:id", validateIdParam, async (req, res) => {
  const monster = await service.getById(req.params.id)

  res.status(200).json({ data: monster })
})

router.post("/", validateCreateMonster, async (req, res) => {
  const newMonster = await service.create(req.body, req.user.id)

  res.status(201).json({
    message: "Monstruo registrado correctamente",
    data: newMonster
  })
})

router.patch("/:id", validateIdParam, validateUpdateMonster, async (req, res) => {
  const updatedMonster = await service.update(req.params.id, req.body)

  res.status(200).json({
    message: "Monstruo actualizado correctamente",
    data: updatedMonster
  })
})

router.delete("/:id", validateIdParam, async (req, res) => {
  const deletedMonster = await service.delete(req.params.id)

  res.status(200).json({
    message: "Monstruo eliminado correctamente",
    data: {
      id: deletedMonster.id,
      name: deletedMonster.name,
      avistamientosEliminados: deletedMonster.avistamientosEliminados
    }
  })
})

module.exports = router
