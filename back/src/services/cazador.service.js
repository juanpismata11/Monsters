"use strict"

const CazadorModel = require("../models/cazador.models")
const AvistamientoModel = require("../models/avistamiento.models")
const AppError = require("../utils/appError")

class CazadorService{
  constructor(){
    this.model = CazadorModel
  }

  // lista de cazadores con cuantos avistamientos ha reportado cada uno
  async getAll(){
    const [cazadores, counts] = await Promise.all([
      this.model.find().sort({ name: 1 }).collation({ locale: "es" }),
      AvistamientoModel.aggregate([{ $group: { _id: "$cazador", total: { $sum: 1 } } }])
    ])

    const totals = new Map(counts.map((c) => [String(c._id), c.total]))

    return cazadores.map((cazador) => ({
      ...cazador.toJSON(),
      totalAvistamientos: totals.get(cazador.id) || 0
    }))
  }

  async getById(id){
    const cazador = await this.findOrFail(id)

    return cazador.toJSON()
  }

  async create(data){
    const cazador = await this.model.create({
      name: data.name.trim(),
      especialidad: data.especialidad.trim(),
      rango: data.rango ?? undefined,
      telefono: data.telefono?.trim() ?? "",
      activo: data.activo ?? true
    })

    return cazador.toJSON()
  }

  async update(id, changes){
    const cazador = await this.findOrFail(id)

    for(const field of ["name", "especialidad"]){
      if(changes[field] !== undefined){
        cazador[field] = changes[field].trim()
      }
    }

    if(changes.rango !== undefined && changes.rango !== null && changes.rango !== ""){
      cazador.rango = changes.rango
    }

    if(changes.telefono !== undefined){
      cazador.telefono = changes.telefono?.trim() ?? ""
    }

    if(changes.activo !== undefined && changes.activo !== null){
      cazador.activo = changes.activo
    }

    return (await cazador.save()).toJSON()
  }

  // no se permite borrar un cazador que tiene avistamientos registrados
  async delete(id){
    const cazador = await this.findOrFail(id)
    const total = await AvistamientoModel.countDocuments({ cazador: id })

    if(total > 0){
      throw new AppError(
        400,
        `No se puede eliminar a "${cazador.name}": tiene ${total} avistamiento(s) registrados. Eliminalos primero.`
      )
    }

    await cazador.deleteOne()

    return cazador.toJSON()
  }

  async findOrFail(id){
    const cazador = await this.model.findById(id)

    if(!cazador){
      throw new AppError(404, `No se encontro el cazador con el id ${id}`)
    }

    return cazador
  }
}

module.exports = CazadorService
