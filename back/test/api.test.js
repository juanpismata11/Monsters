"use strict"

// Pruebas de la API completa contra una base de datos de pruebas.
// Uso: npm test   (usa TEST_MONGODB_URI o mongodb://127.0.0.1:27017/monsters_test)

const { test, before, after, describe } = require("node:test")
const assert = require("node:assert/strict")

process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || "mongodb://127.0.0.1:27017/monsters_test"
process.env.JWT_SECRET = process.env.JWT_SECRET || "clave_de_pruebas"
process.env.FRONTEND_ORIGINS = "http://localhost:5173"
process.env.NODE_ENV = "test"
process.env.ROUTING_PROVIDER = "none" // sin OSRM: rutas en linea recta (pruebas sin internet)

const mongoose = require("mongoose")
const app = require("../src/app")
const { connectDatabase, disconnectDatabase } = require("../src/config/database")

let server
let baseUrl
let token
let userId

async function request(method, path, { body, auth = true, headers = {} } = {}){
  const finalHeaders = { ...headers }

  if(body !== undefined) finalHeaders["Content-Type"] = "application/json"
  if(auth && token) finalHeaders.Authorization = `Bearer ${token}`

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: finalHeaders,
    body: body === undefined ? undefined : (typeof body === "string" ? body : JSON.stringify(body))
  })

  const data = await res.json().catch(() => null)

  return { status: res.status, data }
}

const square = (lng, lat, d = 0.01) => ({
  type: "Polygon",
  coordinates: [[
    [lng - d, lat + d], [lng + d, lat + d], [lng + d, lat - d], [lng - d, lat - d], [lng - d, lat + d]
  ]]
})

before(async () => {
  await connectDatabase()
  await mongoose.connection.dropDatabase()
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()))

  await new Promise((resolve) => {
    server = app.listen(0, () => {
      baseUrl = `http://127.0.0.1:${server.address().port}`
      resolve()
    })
  })
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await mongoose.connection.dropDatabase()
  await disconnectDatabase()
})

describe("generales", () => {
  test("health responde 200", async () => {
    const { status, data } = await request("GET", "/api/health", { auth: false })
    assert.equal(status, 200)
    assert.equal(data.status, "ok")
  })

  test("ruta inexistente de la API responde 404 con formato de error", async () => {
    const { status, data } = await request("GET", "/api/no-existe", { auth: false })
    assert.equal(status, 404)
    assert.equal(data.error.status, 404)
    assert.match(data.error.message, /No existe la ruta/)
  })

  test("JSON mal formado responde 400", async () => {
    const { status, data } = await request("POST", "/api/users/login", { auth: false, body: "{malo" })
    assert.equal(status, 400)
    assert.match(data.error.message, /sintaxis/)
  })

  test("CORS permite el propio origen del servidor (frontend servido por Express)", async () => {
    const { status } = await request("GET", "/api/health", { auth: false, headers: { Origin: baseUrl } })
    assert.equal(status, 200)
    const login = await request("POST", "/api/users/login", { auth: false, headers: { Origin: baseUrl }, body: { email: "x@x.com", password: "y" } })
    assert.equal(login.status, 401)
  })

  test("CORS rechaza un origen no permitido", async () => {
    const { status } = await request("GET", "/api/health", { auth: false, headers: { Origin: "http://malicioso.com" } })
    assert.equal(status, 403)
  })
})

describe("usuarios y sesion", () => {
  test("registro valido responde 201 sin contraseña", async () => {
    const { status, data } = await request("POST", "/api/users/register", {
      auth: false,
      body: { name: "Tester", email: "Tester@Correo.com", password: "secreto1" }
    })
    assert.equal(status, 201)
    assert.equal(data.data.email, "tester@correo.com")
    assert.equal(data.data.password, undefined)
    userId = data.data.id
  })

  test("la contraseña se guarda cifrada con bcrypt", async () => {
    const raw = await mongoose.connection.collection("users").findOne({ email: "tester@correo.com" })
    assert.notEqual(raw.password, "secreto1")
    assert.match(raw.password, /^\$2[aby]\$/)
  })

  test("registro con correo duplicado responde 400", async () => {
    const { status, data } = await request("POST", "/api/users/register", {
      auth: false,
      body: { name: "Otro", email: "tester@correo.com", password: "secreto1" }
    })
    assert.equal(status, 400)
    assert.match(data.error.message, /Ya existe/)
  })

  test("registro con campos invalidos responde 400 con detalles", async () => {
    const { status, data } = await request("POST", "/api/users/register", {
      auth: false,
      body: { name: "A", email: "no-es-correo", password: "123", extra: 1 }
    })
    assert.equal(status, 400)
    assert.ok(data.error.details.length >= 4)
  })

  test("login con contraseña incorrecta responde 401", async () => {
    const { status, data } = await request("POST", "/api/users/login", {
      auth: false,
      body: { email: "tester@correo.com", password: "incorrecta" }
    })
    assert.equal(status, 401)
    assert.equal(data.error.message, "Correo o contraseña incorrectos")
  })

  test("login con correo inexistente responde 401", async () => {
    const { status } = await request("POST", "/api/users/login", {
      auth: false,
      body: { email: "nadie@correo.com", password: "secreto1" }
    })
    assert.equal(status, 401)
  })

  test("login correcto regresa token y usuario", async () => {
    const { status, data } = await request("POST", "/api/users/login", {
      auth: false,
      body: { email: "TESTER@correo.com", password: "secreto1" }
    })
    assert.equal(status, 200)
    assert.ok(data.data.token)
    assert.equal(data.data.user.name, "Tester")
    token = data.data.token
  })

  test("rutas internas sin token responden 401", async () => {
    for(const path of ["/api/monsters", "/api/zonas", "/api/categorias", "/api/cazadores", "/api/avistamientos", "/api/users", "/api/users/me"]){
      const { status } = await request("GET", path, { auth: false })
      assert.equal(status, 401, path)
    }
  })

  test("token invalido responde 401", async () => {
    const { status } = await request("GET", "/api/users/me", { auth: false, headers: { Authorization: "Bearer abc.def.ghi" } })
    assert.equal(status, 401)
  })

  test("GET /me regresa el usuario de la sesion", async () => {
    const { status, data } = await request("GET", "/api/users/me")
    assert.equal(status, 200)
    assert.equal(data.data.id, userId)
  })

  test("no se puede editar la cuenta de otro usuario (403)", async () => {
    const other = await request("POST", "/api/users/register", {
      auth: false,
      body: { name: "Otro usuario", email: "otro@correo.com", password: "secreto2" }
    })
    const { status } = await request("PATCH", `/api/users/${other.data.data.id}`, { body: { name: "Hackeado" } })
    assert.equal(status, 403)
  })

  test("editar la propia cuenta responde 200", async () => {
    const { status, data } = await request("PATCH", `/api/users/${userId}`, { body: { name: "Tester Editado" } })
    assert.equal(status, 200)
    assert.equal(data.data.name, "Tester Editado")
  })
})

const ids = {}

describe("CRUD categorias", () => {
  test("crear", async () => {
    const a = await request("POST", "/api/categorias", { body: { name: "Kaiju", descripcion: "Gigantes", color: "#ff0000" } })
    const b = await request("POST", "/api/categorias", { body: { name: "Espectro" } })
    assert.equal(a.status, 201)
    assert.equal(b.status, 201)
    assert.equal(b.data.data.color, "#2de2e6")
    ids.kaiju = a.data.data.id
    ids.espectro = b.data.data.id
  })

  test("nombre duplicado (sin importar mayusculas) responde 400", async () => {
    const { status } = await request("POST", "/api/categorias", { body: { name: "kaiju" } })
    assert.equal(status, 400)
  })

  test("color invalido responde 400", async () => {
    const { status } = await request("POST", "/api/categorias", { body: { name: "Otra", color: "rojo" } })
    assert.equal(status, 400)
  })

  test("listar incluye totalMonstruos", async () => {
    const { status, data } = await request("GET", "/api/categorias")
    assert.equal(status, 200)
    assert.equal(data.count, 2)
    assert.equal(data.data[0].totalMonstruos, 0)
  })

  test("editar", async () => {
    const { status, data } = await request("PATCH", `/api/categorias/${ids.espectro}`, { body: { descripcion: "Fantasmas" } })
    assert.equal(status, 200)
    assert.equal(data.data.descripcion, "Fantasmas")
  })

  test("id con formato invalido responde 400 y id inexistente 404", async () => {
    assert.equal((await request("GET", "/api/categorias/123")).status, 400)
    assert.equal((await request("GET", `/api/categorias/${new mongoose.Types.ObjectId()}`)).status, 404)
  })
})

describe("monstruos (ubicaciones)", () => {
  test("crear guarda Point [lng, lat] y hace populate de categoria y usuario", async () => {
    const { status, data } = await request("POST", "/api/monsters", {
      body: {
        name: "Godzilla",
        especie: "Godzillasaurus",
        descripcion: "Reptil gigante",
        nivelAmenaza: 5,
        categoria: ids.kaiju,
        location: { type: "Point", coordinates: [-101.6825, 21.123] }
      }
    })
    assert.equal(status, 201)
    assert.deepEqual(data.data.location, { type: "Point", coordinates: [-101.6825, 21.123] })
    assert.equal(data.data.categoria.name, "Kaiju")
    assert.equal(data.data.createdBy.name, "Tester Editado")
    ids.godzilla = data.data.id
  })

  test("crear un segundo monstruo", async () => {
    const { status, data } = await request("POST", "/api/monsters", {
      body: {
        name: "Llorona",
        especie: "Aparicion",
        descripcion: "Lamento nocturno",
        nivelAmenaza: 2,
        categoria: ids.espectro,
        location: { type: "Point", coordinates: [-101.5, 21.3] }
      }
    })
    assert.equal(status, 201)
    ids.llorona = data.data.id
  })

  test("imagen por URL se guarda y se puede quitar con PATCH", async () => {
    const url = "https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Godzilla.jpg/330px-Godzilla.jpg"
    let res = await request("PATCH", `/api/monsters/${ids.godzilla}`, { body: { imagen: url } })
    assert.equal(res.status, 200)
    assert.equal(res.data.data.imagen, url)

    res = await request("GET", "/api/monsters/geojson")
    const feature = res.data.features.find((f) => f.properties.id === ids.godzilla)
    assert.equal(feature.properties.imagen, url)

    res = await request("PATCH", `/api/monsters/${ids.godzilla}`, { body: { imagen: "" } })
    assert.equal(res.status, 200)
    assert.equal(res.data.data.imagen, "")
  })

  test("imagen subida como data URL se guarda en MongoDB", async () => {
    // PNG de 1x1 pixel
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
    const { status, data } = await request("POST", "/api/monsters", {
      body: {
        name: "Mothra",
        especie: "Polilla",
        descripcion: "Con imagen subida",
        nivelAmenaza: 3,
        categoria: ids.kaiju,
        imagen: png,
        location: { type: "Point", coordinates: [-101.6, 21.2] }
      }
    })
    assert.equal(status, 201)
    const stored = await mongoose.connection.collection("monsters").findOne({ _id: new mongoose.Types.ObjectId(data.data.id) })
    assert.equal(stored.imagen, png)
    await request("DELETE", `/api/monsters/${data.data.id}`)
  })

  test("imagen invalida responde 400", async () => {
    for(const imagen of ["hola", "ftp://servidor/kaiju.png", "javascript:alert(1)", "data:text/html;base64,PGgxPg=="]){
      const { status, data } = await request("PATCH", `/api/monsters/${ids.godzilla}`, { body: { imagen } })
      assert.equal(status, 400, imagen)
      assert.match(data.error.details.join(" "), /imagen/i)
    }
  })

  test("validaciones: faltan campos, nivel fuera de rango, coordenadas invertidas", async () => {
    const { status, data } = await request("POST", "/api/monsters", {
      body: {
        name: "X",
        nivelAmenaza: 9,
        categoria: "abc",
        location: { type: "Point", coordinates: [-200, 21.1] }
      }
    })
    assert.equal(status, 400)
    const text = data.error.details.join(" | ")
    assert.match(text, /especie es obligatorio/)
    assert.match(text, /nivel de amenaza/)
    assert.match(text, /categoria no es un identificador/)
    assert.match(text, /longitud/)
  })

  test("categoria inexistente responde 400", async () => {
    const { status } = await request("POST", "/api/monsters", {
      body: {
        name: "Fantasma",
        especie: "Nada",
        descripcion: "No existe su categoria",
        nivelAmenaza: 1,
        categoria: String(new mongoose.Types.ObjectId()),
        location: { type: "Point", coordinates: [-101, 21] }
      }
    })
    assert.equal(status, 400)
  })

  test("editar (como desde el popup)", async () => {
    const { status, data } = await request("PATCH", `/api/monsters/${ids.llorona}`, {
      body: { descripcion: "Se escucha en el Malecon", nivelAmenaza: 3, categoria: ids.kaiju }
    })
    assert.equal(status, 200)
    assert.equal(data.data.nivelAmenaza, 3)
    assert.equal(data.data.categoria.name, "Kaiju")
  })

  test("PATCH vacio responde 400", async () => {
    const { status } = await request("PATCH", `/api/monsters/${ids.llorona}`, { body: {} })
    assert.equal(status, 400)
  })

  test("filtro search parcial sin importar mayusculas", async () => {
    const { data } = await request("GET", "/api/monsters?search=GODZ")
    assert.equal(data.count, 1)
    assert.equal(data.data[0].name, "Godzilla")
  })

  test("filtro search con caracteres especiales no rompe la regex", async () => {
    const { status, data } = await request("GET", "/api/monsters?search=(.*")
    assert.equal(status, 200)
    assert.equal(data.count, 0)
  })

  test("filtro por categoria y por nivel de amenaza", async () => {
    const byCategory = await request("GET", `/api/monsters?category=${ids.kaiju}`)
    assert.equal(byCategory.data.count, 2)

    const byLevel = await request("GET", "/api/monsters?nivelAmenaza=5")
    assert.equal(byLevel.data.count, 1)

    const combined = await request("GET", `/api/monsters?category=${ids.kaiju}&nivelAmenaza=3&search=llo`)
    assert.equal(combined.data.count, 1)
  })

  test("filtros invalidos responden 400", async () => {
    assert.equal((await request("GET", "/api/monsters?nivelAmenaza=7")).status, 400)
    assert.equal((await request("GET", "/api/monsters?category=xyz")).status, 400)
  })

  test("geojson regresa FeatureCollection", async () => {
    const { status, data } = await request("GET", "/api/monsters/geojson")
    assert.equal(status, 200)
    assert.equal(data.type, "FeatureCollection")
    assert.equal(data.features.length, 2)
    assert.equal(data.features[0].geometry.type, "Point")
    assert.ok(data.features[0].properties.categoria.name)
  })

  test("near encuentra monstruos cercanos", async () => {
    const { status, data } = await request("GET", "/api/monsters/near?lng=-101.68&lat=21.12&maxDistance=2000")
    assert.equal(status, 200)
    assert.equal(data.count, 1)
    assert.equal((await request("GET", "/api/monsters/near?lng=abc")).status, 400)
  })

  test("no se puede eliminar una categoria con monstruos", async () => {
    const { status, data } = await request("DELETE", `/api/categorias/${ids.kaiju}`)
    assert.equal(status, 400)
    assert.match(data.error.message, /No se puede eliminar/)
  })
})

describe("zonas (Polygon)", () => {
  test("crear zona valida", async () => {
    const { status, data } = await request("POST", "/api/zonas", {
      body: { name: "Centro", nivelRiesgo: 5, geometry: square(-101.6825, 21.123) }
    })
    assert.equal(status, 201)
    assert.equal(data.data.geometry.type, "Polygon")
    assert.equal(data.data.totalMonstruos, 1)
    ids.zona = data.data.id
  })

  test("poligono abierto o con pocos vertices responde 400", async () => {
    const open = await request("POST", "/api/zonas", {
      body: { name: "Abierta", geometry: { type: "Polygon", coordinates: [[[-101, 21], [-101.1, 21], [-101.1, 21.1], [-101, 21.2]]] } }
    })
    assert.equal(open.status, 400)

    const few = await request("POST", "/api/zonas", {
      body: { name: "Corta", geometry: { type: "Polygon", coordinates: [[[-101, 21], [-101.1, 21], [-101, 21]]] } }
    })
    assert.equal(few.status, 400)
  })

  test("poligono que se cruza a si mismo responde 400 (indice 2dsphere)", async () => {
    const { status, data } = await request("POST", "/api/zonas", {
      body: {
        name: "Mono",
        geometry: { type: "Polygon", coordinates: [[[-101, 21], [-100.9, 21.1], [-100.9, 21], [-101, 21.1], [-101, 21]]] }
      }
    })
    assert.equal(status, 400)
    assert.match(data.error.message, /geometria/)
  })

  test("listar y filtrar monstruos dentro de la zona ($geoWithin)", async () => {
    const zonas = await request("GET", "/api/zonas")
    assert.equal(zonas.data.count, 1)

    const inside = await request("GET", `/api/monsters?zona=${ids.zona}`)
    assert.equal(inside.data.count, 1)
    assert.equal(inside.data.data[0].name, "Godzilla")

    const missing = await request("GET", `/api/monsters?zona=${new mongoose.Types.ObjectId()}`)
    assert.equal(missing.status, 404)
  })

  test("editar zona", async () => {
    const { status, data } = await request("PATCH", `/api/zonas/${ids.zona}`, { body: { name: "Centro Historico" } })
    assert.equal(status, 200)
    assert.equal(data.data.name, "Centro Historico")
  })
})

describe("CRUD cazadores y avistamientos", () => {
  test("crear cazador", async () => {
    const { status, data } = await request("POST", "/api/cazadores", {
      body: { name: "Ramona", especialidad: "Kaijus", rango: "Leyenda", telefono: "477 555 0101" }
    })
    assert.equal(status, 201)
    assert.equal(data.data.activo, true)
    ids.cazador = data.data.id
  })

  test("cazador con rango o telefono invalido responde 400", async () => {
    const { status } = await request("POST", "/api/cazadores", {
      body: { name: "Mal", especialidad: "Nada", rango: "Dios", telefono: "abc" }
    })
    assert.equal(status, 400)
  })

  test("editar cazador", async () => {
    const { status, data } = await request("PATCH", `/api/cazadores/${ids.cazador}`, { body: { activo: false } })
    assert.equal(status, 200)
    assert.equal(data.data.activo, false)
  })

  test("crear avistamiento con populate de monstruo y cazador", async () => {
    const { status, data } = await request("POST", "/api/avistamientos", {
      body: { monster: ids.godzilla, cazador: ids.cazador, fecha: "2026-11-20T22:15:00.000Z", notas: "Huellas" }
    })
    assert.equal(status, 201)
    assert.equal(data.data.monster.name, "Godzilla")
    assert.equal(data.data.cazador.name, "Ramona")
    assert.equal(data.data.estado, "pendiente")
    ids.avistamiento = data.data.id
  })

  test("avistamiento con referencias inexistentes o fecha invalida responde 400", async () => {
    const bad = await request("POST", "/api/avistamientos", {
      body: { monster: String(new mongoose.Types.ObjectId()), cazador: ids.cazador, fecha: "2026-01-01" }
    })
    assert.equal(bad.status, 400)

    const badDate = await request("POST", "/api/avistamientos", {
      body: { monster: ids.godzilla, cazador: ids.cazador, fecha: "ayer" }
    })
    assert.equal(badDate.status, 400)
  })

  test("editar y filtrar avistamientos por estado", async () => {
    const edited = await request("PATCH", `/api/avistamientos/${ids.avistamiento}`, { body: { estado: "verificado" } })
    assert.equal(edited.status, 200)

    const list = await request("GET", "/api/avistamientos?estado=verificado")
    assert.equal(list.data.count, 1)
    assert.equal((await request("GET", "/api/avistamientos?estado=otro")).status, 400)
  })

  test("no se puede eliminar un cazador con avistamientos", async () => {
    const { status } = await request("DELETE", `/api/cazadores/${ids.cazador}`)
    assert.equal(status, 400)
  })

  test("eliminar monstruo elimina sus avistamientos en cascada", async () => {
    const { status, data } = await request("DELETE", `/api/monsters/${ids.godzilla}`)
    assert.equal(status, 200)
    assert.equal(data.data.avistamientosEliminados, 1)

    const list = await request("GET", "/api/avistamientos")
    assert.equal(list.data.count, 0)
    assert.equal((await request("GET", `/api/monsters/${ids.godzilla}`)).status, 404)
  })

  test("ahora si se pueden eliminar cazador, avistamiento inexistente da 404", async () => {
    assert.equal((await request("DELETE", `/api/cazadores/${ids.cazador}`)).status, 200)
    assert.equal((await request("DELETE", `/api/avistamientos/${ids.avistamiento}`)).status, 404)
  })

  test("eliminar zona y categoria vacia", async () => {
    assert.equal((await request("DELETE", `/api/zonas/${ids.zona}`)).status, 200)
    assert.equal((await request("GET", "/api/zonas")).data.count, 0)
    assert.equal((await request("DELETE", `/api/categorias/${ids.espectro}`)).status, 200)
  })
})

describe("patrones de movimiento", () => {
  const geo = require("../src/utils/geo")
  const { advanceAll } = require("../src/services/movement.service")
  const MonsterModel = require("../src/models/monster.models")
  const LEON = [-101.6825, 21.123]
  const local = {}

  const monsterBody = (extra) => ({
    name: "Kaiju movil",
    especie: "Kaiju Categoria III",
    descripcion: "Prueba de movimiento",
    nivelAmenaza: 3,
    categoria: local.categoria,
    location: { type: "Point", coordinates: LEON },
    ...extra
  })

  before(async () => {
    const { data } = await request("POST", "/api/categorias", { body: { name: "Movil", color: "#00ff00" } })
    local.categoria = data.data.id
  })

  test("utilidades: punto a la mitad de una ruta y ruta ciclica", () => {
    const coords = [[0, 0], [0, 1]]
    const cum = geo.cumulativeDistances(coords)
    const half = geo.positionAt(coords, cum, cum[1] / 2)
    assert.ok(Math.abs(half.coordinates[1] - 0.5) < 1e-6)
    assert.equal(Math.round(half.heading), 0) // rumbo norte

    // 10 km/h durante 1 h sobre un bucle de ~2.2 km: da varias vueltas y nunca "llega"
    const state = geo.routeState(
      { patron: "patrulla", velocidad: 10, inicio: new Date(0), ciclico: true, ruta: { coordinates: [[0, 0], [0, 0.01], [0, 0]] } },
      new Date(3_600_000)
    )
    assert.equal(state.llego, false)
    assert.ok(state.distance < state.total)
  })

  test("crear con patron oceano calcula una LineString hacia la costa mas cercana", async () => {
    const { status, data } = await request("POST", "/api/monsters", {
      body: monsterBody({ movimiento: { patron: "oceano", velocidad: 40 } })
    })
    assert.equal(status, 201)
    const mov = data.data.movimiento
    assert.equal(mov.patron, "oceano")
    assert.equal(mov.ruta.type, "LineString")
    assert.deepEqual(mov.ruta.coordinates[0], LEON) // empieza donde se reporto
    assert.match(mov.destino, /Océano|Golfo/)
    assert.ok(mov.distanciaTotal > 100000)
    assert.equal(mov.llego, false)
    local.id = data.data.id
  })

  test("advanceAll mueve la ubicacion guardada segun la velocidad y el tiempo", async () => {
    const before = await MonsterModel.findById(local.id).lean()
    const oneHourLater = new Date(before.movimiento.inicio.getTime() + 3_600_000)

    await advanceAll(oneHourLater)

    const after = await MonsterModel.findById(local.id).lean()
    const moved = geo.haversine(LEON, after.location.coordinates)
    assert.ok(moved > 38500 && moved < 41500, `avanzo ${moved} m en 1 h a 40 km/h`)
    assert.equal(after.updatedAt.getTime(), before.updatedAt.getTime()) // moverse no es una edicion
  })

  test("cambiar solo la velocidad conserva la ruta sin saltos", async () => {
    const before = await request("GET", `/api/monsters/${local.id}`)
    const { status, data } = await request("PATCH", `/api/monsters/${local.id}`, {
      body: { movimiento: { patron: "oceano", velocidad: 80 } }
    })
    assert.equal(status, 200)
    assert.equal(data.data.movimiento.velocidad, 80)
    assert.deepEqual(data.data.movimiento.ruta.coordinates, before.data.data.movimiento.ruta.coordinates)
    const jump = geo.haversine(before.data.data.location.coordinates, data.data.location.coordinates)
    assert.ok(jump < 200, `salto de ${jump} m`)
  })

  test("geojson incluye la hora del servidor y la ruta", async () => {
    const { data } = await request("GET", "/api/monsters/geojson")
    assert.ok(!Number.isNaN(Date.parse(data.serverTime)))
    const feature = data.features.find((f) => f.properties.id === local.id)
    assert.equal(feature.properties.movimiento.ruta.type, "LineString")
  })

  test("patrulla: ruta en bucle que nunca termina", async () => {
    const { status, data } = await request("PATCH", `/api/monsters/${local.id}`, { body: { movimiento: { patron: "patrulla" } } })
    assert.equal(status, 200)
    const mov = data.data.movimiento
    assert.equal(mov.ciclico, true)
    assert.equal(mov.velocidad, 80) // conserva la velocidad anterior
    assert.deepEqual(mov.ruta.coordinates[0], mov.ruta.coordinates[mov.ruta.coordinates.length - 1])
    const muchLater = geo.routeState(mov, new Date(Date.now() + 100 * 3_600_000))
    assert.equal(muchLater.llego, false)
  })

  test("estatico: el monstruo se queda donde iba", async () => {
    const before = await request("GET", `/api/monsters/${local.id}`)
    const { status, data } = await request("PATCH", `/api/monsters/${local.id}`, { body: { movimiento: { patron: "estatico" } } })
    assert.equal(status, 200)
    assert.equal(data.data.movimiento.patron, "estatico")
    assert.equal(data.data.movimiento.ruta, undefined)
    assert.ok(geo.haversine(before.data.data.location.coordinates, data.data.location.coordinates) < 100)
  })

  test("al terminar una ruta no ciclica queda marcado como llego", async () => {
    const { data } = await request("POST", "/api/monsters", {
      body: monsterBody({ name: "Kaiju veloz", movimiento: { patron: "deambular", velocidad: 2000 } })
    })
    const ruta = data.data.movimiento.ruta.coordinates
    await advanceAll(new Date(Date.now() + 3_600_000))
    const stored = await MonsterModel.findById(data.data.id).lean()
    assert.equal(stored.movimiento.llego, true)
    assert.deepEqual(stored.location.coordinates, ruta[ruta.length - 1])
  })

  test("movimiento invalido responde 400", async () => {
    for(const movimiento of [{ patron: "volar" }, { patron: "oceano", velocidad: 0 }, { patron: "oceano", ruta: [] }, "oceano"]){
      const { status, data } = await request("POST", "/api/monsters", { body: monsterBody({ movimiento }) })
      assert.equal(status, 400, JSON.stringify(movimiento))
      assert.match(data.error.details.join(" "), /movimiento|patron|velocidad/i)
    }
  })
})
