"use strict"

const MonsterModel = require("../models/monster.models")
const CategoriaModel = require("../models/categoria.models")
const ZonaModel = require("../models/zona.models")
const AvistamientoModel = require("../models/avistamiento.models")
const AppError = require("../utils/appError")

const DEFAULT_MAX_DISTANCE = 5000 // metros

// relaciones que se llenan con populate (la tabla muestra el nombre, no el ObjectId)
const POPULATE = [
  { path: "categoria", select: "name color" },
  { path: "createdBy", select: "name email" }
]

// evita que caracteres como . * ( ) se interpreten como expresion regular
function escapeRegex(text){
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

// imagen opcional: URL o data URL ya validada; cualquier valor vacio se guarda como ""
function cleanImagen(imagen){
  return typeof imagen === "string" ? imagen.trim() : ""
}

class MonsterService{
  constructor(){
    this.model = MonsterModel
  }

  // filtros opcionales: ver buildFilter
  async getAll(filters = {}){
    const query = await this.buildFilter(filters)
    const monsters = await this.model
      .find(query)
      .populate(POPULATE)
      .sort({ createdAt: -1 })

    return monsters.map((monster) => monster.toJSON())
  }

  async getById(id){
    const monster = await this.findOrFail(id)
    await monster.populate(POPULATE)

    return monster.toJSON()
  }

  async create(data, userId){
    await this.ensureCategoriaExists(data.categoria)

    const monster = await this.model.create({
      name: data.name.trim(),
      especie: data.especie.trim(),
      descripcion: data.descripcion.trim(),
      nivelAmenaza: data.nivelAmenaza,
      imagen: cleanImagen(data.imagen),
      categoria: data.categoria,
      createdBy: userId,
      location: {
        type: "Point",
        coordinates: data.location.coordinates // [lng, lat]
      }
    })

    await monster.populate(POPULATE)

    return monster.toJSON()
  }

  async update(id, changes){
    const monster = await this.findOrFail(id)

    for(const field of ["name", "especie", "descripcion"]){
      if(changes[field] !== undefined){
        monster[field] = changes[field].trim()
      }
    }

    if(changes.nivelAmenaza !== undefined){
      monster.nivelAmenaza = changes.nivelAmenaza
    }

    // "" (o null) quita la imagen
    if(changes.imagen !== undefined){
      monster.imagen = cleanImagen(changes.imagen)
    }

    if(changes.categoria !== undefined){
      await this.ensureCategoriaExists(changes.categoria)
      monster.categoria = changes.categoria
    }

    if(changes.location !== undefined){
      monster.location = {
        type: "Point",
        coordinates: changes.location.coordinates
      }
    }

    await monster.save()
    await monster.populate(POPULATE)

    return monster.toJSON()
  }

  // al eliminar un monstruo tambien se eliminan sus avistamientos
  async delete(id){
    const monster = await this.model.findByIdAndDelete(id)

    if(!monster){
      throw new AppError(404, `No se encontro el monstruo con el id ${id}`)
    }

    const { deletedCount } = await AvistamientoModel.deleteMany({ monster: id })

    return { ...monster.toJSON(), avistamientosEliminados: deletedCount }
  }

  // ---------- consultas geoespaciales ----------

  // monstruos cercanos a un punto, ordenados del mas cercano al mas lejano
  async getNear({ lng, lat, maxDistance = DEFAULT_MAX_DISTANCE }){
    const monsters = await this.model
      .find({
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
      .populate(POPULATE)

    return monsters.map((monster) => monster.toJSON())
  }

  // FeatureCollection lista para Leaflet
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
    const monster = await this.model.findById(id)

    if(!monster){
      throw new AppError(404, `No se encontro el monstruo con el id ${id}`)
    }

    return monster
  }

  async ensureCategoriaExists(categoriaId){
    const exists = await CategoriaModel.exists({ _id: categoriaId })

    if(!exists){
      throw new AppError(400, "La categoria indicada no existe")
    }
  }

  // filtros opcionales (ya validados por el middleware):
  //   search       -> nombre (texto parcial, sin importar mayusculas)
  //   category     -> id de la categoria
  //   nivelAmenaza -> nivel de amenaza exacto (1 a 5)
  //   zona         -> solo los monstruos que estan dentro del poligono de la zona ($geoWithin)
  async buildFilter({ search, category, nivelAmenaza, zona }){
    const query = {}

    const text = typeof search === "string" ? search.trim() : ""

    if(text){
      query.name = { $regex: escapeRegex(text), $options: "i" }
    }

    if(category){
      query.categoria = category
    }

    if(nivelAmenaza){
      query.nivelAmenaza = Number(nivelAmenaza)
    }

    if(zona){
      const zonaDoc = await ZonaModel.findById(zona)

      if(!zonaDoc){
        throw new AppError(404, `No se encontro la zona con el id ${zona}`)
      }

      query.location = {
        $geoWithin: {
          $geometry: {
            type: "Polygon",
            coordinates: zonaDoc.geometry.coordinates
          }
        }
      }
    }

    return query
  }
}

module.exports = MonsterService
