"use strict"

const AvistamientoModel = require("../models/avistamiento.models")
const MonsterModel = require("../models/monster.models")
const CazadorModel = require("../models/cazador.models")
const AppError = require("../utils/appError")

const POPULATE = [
  { path: "monster", select: "name especie nivelAmenaza" },
  { path: "cazador", select: "name rango" },
  { path: "createdBy", select: "name" }
]

class AvistamientoService{
  constructor(){
    this.model = AvistamientoModel
  }

  // filtros opcionales: estado, monster, cazador
  async getAll({ estado, monster, cazador } = {}){
    const query = {}

    if(estado) query.estado = estado
    if(monster) query.monster = monster
    if(cazador) query.cazador = cazador

    const avistamientos = await this.model
      .find(query)
      .populate(POPULATE)
      .sort({ fecha: -1 })

    return avistamientos.map((a) => a.toJSON())
  }

  async getById(id){
    const avistamiento = await this.findOrFail(id)
    await avistamiento.populate(POPULATE)

    return avistamiento.toJSON()
  }

  async create(data, userId){
    await this.ensureRelations(data)

    const avistamiento = await this.model.create({
      monster: data.monster,
      cazador: data.cazador,
      fecha: new Date(data.fecha),
      estado: data.estado ?? undefined,
      notas: data.notas?.trim() ?? "",
      createdBy: userId
    })

    await avistamiento.populate(POPULATE)

    return avistamiento.toJSON()
  }

  async update(id, changes){
    const avistamiento = await this.findOrFail(id)

    await this.ensureRelations(changes)

    if(changes.monster !== undefined) avistamiento.monster = changes.monster
    if(changes.cazador !== undefined) avistamiento.cazador = changes.cazador
    if(changes.fecha !== undefined) avistamiento.fecha = new Date(changes.fecha)

    if(changes.estado !== undefined && changes.estado !== null && changes.estado !== ""){
      avistamiento.estado = changes.estado
    }

    if(changes.notas !== undefined){
      avistamiento.notas = changes.notas?.trim() ?? ""
    }

    await avistamiento.save()
    await avistamiento.populate(POPULATE)

    return avistamiento.toJSON()
  }

  async delete(id){
    const avistamiento = await this.model.findByIdAndDelete(id)

    if(!avistamiento){
      throw new AppError(404, `No se encontro el avistamiento con el id ${id}`)
    }

    return avistamiento.toJSON()
  }

  // ---------- auxiliares ----------

  async findOrFail(id){
    const avistamiento = await this.model.findById(id)

    if(!avistamiento){
      throw new AppError(404, `No se encontro el avistamiento con el id ${id}`)
    }

    return avistamiento
  }

  // el monstruo y el cazador referenciados deben existir
  async ensureRelations({ monster, cazador }){
    if(monster !== undefined && !(await MonsterModel.exists({ _id: monster }))){
      throw new AppError(400, "El monstruo indicado no existe")
    }

    if(cazador !== undefined && !(await CazadorModel.exists({ _id: cazador }))){
      throw new AppError(400, "El cazador indicado no existe")
    }
  }
}

module.exports = AvistamientoService
