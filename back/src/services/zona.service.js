"use strict"

const ZonaModel = require("../models/zona.models")
const MonsterModel = require("../models/monster.models")
const AppError = require("../utils/appError")

const POPULATE = { path: "createdBy", select: "name email" }

class ZonaService{
  constructor(){
    this.model = ZonaModel
  }

  // cada zona incluye cuantos monstruos hay dentro de su poligono
  async getAll(){
    const zonas = await this.model.find().populate(POPULATE).sort({ createdAt: 1 })

    return Promise.all(zonas.map((zona) => this.withMonsterCount(zona)))
  }

  async getById(id){
    const zona = await this.findOrFail(id)
    await zona.populate(POPULATE)

    return this.withMonsterCount(zona)
  }

  async create(data, userId){
    const zona = await this.model.create({
      name: data.name.trim(),
      descripcion: data.descripcion?.trim() ?? "",
      nivelRiesgo: data.nivelRiesgo ?? 3,
      geometry: {
        type: "Polygon",
        coordinates: data.geometry.coordinates // [[[lng, lat], ...]]
      },
      createdBy: userId
    })

    await zona.populate(POPULATE)

    return this.withMonsterCount(zona)
  }

  async update(id, changes){
    const zona = await this.findOrFail(id)

    if(changes.name !== undefined){
      zona.name = changes.name.trim()
    }

    if(changes.descripcion !== undefined){
      zona.descripcion = changes.descripcion?.trim() ?? ""
    }

    if(changes.nivelRiesgo !== undefined && changes.nivelRiesgo !== null){
      zona.nivelRiesgo = changes.nivelRiesgo
    }

    if(changes.geometry !== undefined){
      zona.geometry = {
        type: "Polygon",
        coordinates: changes.geometry.coordinates
      }
    }

    await zona.save()
    await zona.populate(POPULATE)

    return this.withMonsterCount(zona)
  }

  async delete(id){
    const zona = await this.model.findByIdAndDelete(id)

    if(!zona){
      throw new AppError(404, `No se encontro la zona con el id ${id}`)
    }

    return zona.toJSON()
  }

  // ---------- auxiliares ----------

  async findOrFail(id){
    const zona = await this.model.findById(id)

    if(!zona){
      throw new AppError(404, `No se encontro la zona con el id ${id}`)
    }

    return zona
  }

  async withMonsterCount(zona){
    const totalMonstruos = await MonsterModel.countDocuments({
      location: {
        $geoWithin: {
          $geometry: { type: "Polygon", coordinates: zona.geometry.coordinates }
        }
      }
    })

    return { ...zona.toJSON(), totalMonstruos }
  }
}

module.exports = ZonaService
