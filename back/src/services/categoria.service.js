"use strict"

const CategoriaModel = require("../models/categoria.models")
const MonsterModel = require("../models/monster.models")
const AppError = require("../utils/appError")

class CategoriaService{
  constructor(){
    this.model = CategoriaModel
  }

  // lista de categorias con cuantos monstruos tiene cada una
  async getAll(){
    const [categorias, counts] = await Promise.all([
      this.model.find().sort({ name: 1 }).collation({ locale: "es" }),
      MonsterModel.aggregate([{ $group: { _id: "$categoria", total: { $sum: 1 } } }])
    ])

    const totals = new Map(counts.map((c) => [String(c._id), c.total]))

    return categorias.map((categoria) => ({
      ...categoria.toJSON(),
      totalMonstruos: totals.get(categoria.id) || 0
    }))
  }

  async getById(id){
    const categoria = await this.findOrFail(id)

    return categoria.toJSON()
  }

  async create(data){
    await this.ensureNameAvailable(data.name)

    const categoria = await this.model.create({
      name: data.name.trim(),
      descripcion: data.descripcion?.trim() ?? "",
      color: data.color ?? undefined
    })

    return categoria.toJSON()
  }

  async update(id, changes){
    const categoria = await this.findOrFail(id)

    if(changes.name !== undefined){
      await this.ensureNameAvailable(changes.name, id)
      categoria.name = changes.name.trim()
    }

    if(changes.descripcion !== undefined){
      categoria.descripcion = changes.descripcion?.trim() ?? ""
    }

    if(changes.color !== undefined && changes.color !== null && changes.color !== ""){
      categoria.color = changes.color
    }

    return (await categoria.save()).toJSON()
  }

  // no se permite borrar una categoria que todavia usan los monstruos
  async delete(id){
    const categoria = await this.findOrFail(id)
    const total = await MonsterModel.countDocuments({ categoria: id })

    if(total > 0){
      throw new AppError(
        400,
        `No se puede eliminar "${categoria.name}": tiene ${total} monstruo(s) registrados. Cambialos de categoria primero.`
      )
    }

    await categoria.deleteOne()

    return categoria.toJSON()
  }

  // ---------- auxiliares ----------

  async findOrFail(id){
    const categoria = await this.model.findById(id)

    if(!categoria){
      throw new AppError(404, `No se encontro la categoria con el id ${id}`)
    }

    return categoria
  }

  // el nombre es unico sin importar mayusculas
  async ensureNameAvailable(name, ignoreId = null){
    const existing = await this.model
      .findOne({ name: name.trim() })
      .collation({ locale: "es", strength: 2 })

    if(existing && existing.id !== ignoreId){
      throw new AppError(400, `Ya existe la categoria "${existing.name}"`)
    }
  }
}

module.exports = CategoriaService
