"use strict"

const mongoose = require("mongoose")

const MonsterModel = require("../models/monster.models")
const AppError = require("../utils/appError")

const DEFAULT_MAX_DISTANCE = 5000 // metros

// evita que caracteres como . * ( ) se interpreten como expresion regular
function escapeRegex(text){
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

class MonsterService{
  constructor(){
    this.model = MonsterModel
  }

  // filtros opcionales: ver buildFilter
  async getAll(filters = {}){
    const query = this.buildFilter(filters)
    const monsters = await this.model.find(query).sort({ createdAt: -1 })

    return monsters.map((monster) => monster.toJSON())
  }

  async getById(id){
    const monster = await this.findOrFail(id)

    return monster.toJSON()
  }

  async create(data){
    try{
      const monster = await this.model.create({
        name: data.name.trim(),
        especie: data.especie.trim(),
        descripcion: data.descripcion.trim(),
        nivelAmenaza: data.nivelAmenaza,
        location: {
          type: "Point",
          coordinates: data.location.coordinates
        }
      })

      return monster.toJSON()
    } catch(error){
      throw this.toAppError(error)
    }
  }

  async update(id, changes){
    const monster = await this.findOrFail(id)

    const textFields = ["name", "especie", "descripcion"]

    textFields.forEach((field) => {
      if(changes[field] !== undefined){
        monster[field] = changes[field].trim()
      }
    })

    if(changes.nivelAmenaza !== undefined){
      monster.nivelAmenaza = changes.nivelAmenaza
    }

    if(changes.location !== undefined){
      monster.location = {
        type: "Point",
        coordinates: changes.location.coordinates
      }
    }

    try{
      return (await monster.save()).toJSON()
    } catch(error){
      throw this.toAppError(error)
    }
  }

  async delete(id){
    const monster = mongoose.isValidObjectId(id)
      ? await this.model.findByIdAndDelete(id)
      : null

    if(!monster){
      throw new AppError(404, `No se encontro el monstruo con el id ${id}`)
    }

    return monster.toJSON()
  }

  // ---------- consultas geoespaciales ----------

  // monstruos cercanos a un punto, ordenados del mas cercano al mas lejano
  async getNear({ lng, lat, maxDistance = DEFAULT_MAX_DISTANCE }){
    const monsters = await this.model.find({
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [Number(lng), Number(lat)]
          },
          $maxDistance: Number(maxDistance)
        }
      }
    })

    return monsters.map((monster) => monster.toJSON())
  }

  // FeatureCollection lista para Leaflet / Mapbox / OpenLayers
  async getGeoJSON(filters = {}){
    const monsters = await this.getAll(filters)

    return {
      type: "FeatureCollection",
      features: monsters.map(({ location, ...properties }) => ({
        type: "Feature",
        geometry: location,
        properties
      }))
    }
  }

  // ---------- auxiliares ----------

  async findOrFail(id){
    const monster = mongoose.isValidObjectId(id)
      ? await this.model.findById(id)
      : null

    if(!monster){
      throw new AppError(404, `No se encontro el monstruo con el id ${id}`)
    }

    return monster
  }

  // lista de especies (categorias) registradas, para llenar el filtro del frontend
  async getCategories(){
    const categories = await this.model.distinct("especie")

    return categories.sort((a, b) => a.localeCompare(b, "es"))
  }

  // filtros opcionales:
  //   search       -> nombre (texto parcial, sin importar mayusculas)
  //   category     -> especie (texto parcial, sin importar mayusculas). Alias: especie
  //   nivelAmenaza -> nivel de amenaza exacto (1 a 5)
  buildFilter({ search, category, especie, nivelAmenaza }){
    const query = {}

    const text = typeof search === "string" ? search.trim() : ""

    if(text){
      query.name = { $regex: escapeRegex(text), $options: "i" }
    }

    const categoryValue = category ?? especie
    const categoryText = typeof categoryValue === "string" ? categoryValue.trim() : ""

    if(categoryText){
      query.especie = { $regex: escapeRegex(categoryText), $options: "i" }
    }

    if(nivelAmenaza !== undefined && nivelAmenaza !== ""){
      const nivel = Number(nivelAmenaza)

      if(!Number.isInteger(nivel) || nivel < 1 || nivel > 5){
        throw new AppError(400, "El filtro nivelAmenaza debe ser un numero entero entre 1 y 5")
      }

      query.nivelAmenaza = nivel
    }

    return query
  }

  // convierte errores de mongoose en AppError
  toAppError(error){
    if(error.name === "ValidationError"){
      const details = Object.values(error.errors).map((e) => e.message)

      return new AppError(400, "La informacion enviada no es valida", details)
    }

    return error
  }
}

module.exports = MonsterService
