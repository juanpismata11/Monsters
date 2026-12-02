# Centinela: red de vigilancia de monstruos

Aplicación web georreferenciada para **registrar, rastrear y contener avistamientos de monstruos** en León, Gto.
Los operadores marcan en el mapa la ubicación exacta de cada criatura y dibujan **zonas de riesgo**
(polígonos). Así saben qué monstruos hay dentro de cada perímetro, qué cazadores los reportaron y en qué estado
está cada avistamiento.

La ubicación es el centro de la solución: cada monstruo es un `GeoJSON Point`, cada zona es un `GeoJSON Polygon`,
y las consultas `$geoWithin` y `$near` responden "qué hay dentro de esta zona" y "qué hay cerca de este punto".

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite, React Router, Leaflet / React-Leaflet, **Leaflet-Geoman** (trazo de zonas) |
| Backend | Node.js + Express 5, organizado por capas |
| Base de datos | MongoDB Atlas + Mongoose (índices `2dsphere`) |
| Seguridad | Contraseñas con **bcrypt**, sesión con **JWT**, variables en `.env` |

## Funcionalidades

- **Inicio de sesión y registro**: las credenciales se validan contra MongoDB (bcrypt), los correos no se pueden repetir y las vistas internas están protegidas.
- **Mapa táctico**:
  - Clic en el mapa para registrar un monstruo (nombre, especie, categoría, descripción, imagen, nivel de amenaza y coordenadas).
  - **Imagen del kaiju**: se puede pegar una URL pública o subir un archivo; el archivo se reduce a 640 px, se comprime a JPEG y se guarda en MongoDB como data URL. Se ve en el popup y en la tabla.
  - Popup de cada monstruo para **editarlo o eliminarlo ahí mismo**.
  - **Patrones de movimiento**: al reportar (o editar) un monstruo se elige cómo se mueve desde ese punto. Ver [Patrones de movimiento](#patrones-de-movimiento).
  - **Zonas**: se dibujan con polígono o rectángulo, se les pone nombre y nivel de riesgo, se guardan como Polygon y se vuelven a cargar al abrir la app. Desde el panel de zonas se pueden ver, filtrar, editar y eliminar.
- **Búsqueda y filtros en el backend**: `?search=` (nombre parcial, sin importar mayúsculas), `&category=`, `&nivelAmenaza=` y `&zona=` (monstruos dentro del polígono). El resultado se ve en el mapa y en la tabla.
- **Tabla en vivo**: muestra todos los datos de cada ubicación (menos el ID), con la categoría y el usuario por nombre. Se actualiza sin recargar la página al crear, editar o eliminar, y cada 20 s.
- **Administración** (3 CRUD): Categorías, Cazadores y Avistamientos.

## Modelos y relaciones

```
User ──< Monster >── Categoria        monster.categoria → Categoria   (ObjectId + populate)
  │         │                          monster.createdBy → User
  │         └──< Avistamiento >── Cazador
  │                                    avistamiento.monster → Monster
  │                                    avistamiento.cazador → Cazador
  └──< Zona                            zona.createdBy → User
```

| Colección | Campos principales |
|---|---|
| `users` | name, email (único), password (bcrypt, `select: false`) |
| `monsters` | name, especie, descripcion, imagen (URL o data URL), nivelAmenaza (1-5), categoria, createdBy, `location: Point [lng, lat]` + 2dsphere (posición actual), `movimiento` (patrón, velocidad, inicio, `ruta: LineString`) |
| `zonas` | name, descripcion, nivelRiesgo (1-5), createdBy, `geometry: Polygon [[[lng, lat], ...]]` + 2dsphere |
| `categorias` | name (único), descripcion, color |
| `cazadores` | name, especialidad, rango, telefono, activo |
| `avistamientos` | monster, cazador, fecha, estado (pendiente/verificado/descartado), notas, createdBy |

Reglas de integridad:
- No se puede borrar una categoría que todavía tiene monstruos.
- No se puede borrar un cazador que tiene avistamientos.
- Al borrar un monstruo también se borran sus avistamientos.

## Patrones de movimiento

| Patrón | Qué hace |
|---|---|
| Estático | Se queda en el punto reportado. |
| Hacia el océano | Avanza por carreteras hasta la costa más cercana (Manzanillo, Lázaro Cárdenas, Tampico, etc.) y se detiene al llegar. |
| Patrulla urbana | Recorre en bucle calles cercanas (0.5–1.3 km alrededor) sin terminar nunca. |
| Deambular | Se aleja 8–15 km en una dirección al azar y se detiene. |

Cómo funciona:
1. Al guardar el patrón, el servidor calcula la ruta **por calles reales** con [OSRM](https://project-osrm.org/) y la guarda como **GeoJSON LineString** (simplificada con Douglas-Peucker). Si OSRM no responde, la ruta es una línea recta.
2. La posición **no se guarda segundo a segundo**: se calcula como `distancia = offset + velocidad × (ahora − inicio)` sobre la ruta (`back/src/utils/geo.js`).
3. Un temporizador del servidor copia esa posición a `location` cada 15 s, así los filtros `$geoWithin` (zonas) y `$near` siguen siendo correctos. Moverse no cambia `updatedAt`.
4. El navegador aplica la misma fórmula (`front/src/movement/geo.js`) cada segundo, sincronizado con la hora del servidor (`serverTime` en `/api/monsters/geojson`): el marcador avanza con una flecha de rumbo, se dibuja la ruta restante y el popup muestra destino, progreso y tiempo estimado.
5. Cambiar solo la velocidad continúa en la misma ruta sin saltos; cambiar de patrón calcula una ruta nueva desde la posición actual.

API: `POST/PATCH /api/monsters` aceptan `"movimiento": { "patron": "oceano", "velocidad": 40 }` (velocidad en km/h, 1–2000).
Variables opcionales: `OSRM_URL` (otro servidor OSRM) y `ROUTING_PROVIDER=none` (sin OSRM; lo usan las pruebas).

## Estructura del backend

```
back/src
├── config/        conexión a MongoDB
├── models/        esquemas de Mongoose (uno por colección)
├── routes/        solo reciben la petición y llaman al servicio
├── services/      lógica y operaciones con MongoDB (uno por entidad)
├── middlewares/   validación (validate.js + un validador por entidad), auth (JWT) y errores
├── utils/         AppError, jwt, objectId
├── data/          datos de prueba (npm run seed)
├── app.js         configuración de Express
└── index.js       arranque del servidor
```

Errores: `AppError(status, message, details)` → `notFoundHandler` (404) → `logErrors` → `errorHandler`.
Este último también convierte los errores de Mongoose y MongoDB (validación, cast, duplicados, geometría inválida) en 400.

Códigos HTTP: `200` consultas, ediciones y eliminaciones · `201` creación · `400` validación · `401` sin sesión o credenciales incorrectas · `403` cuenta ajena u origen CORS no permitido · `404` no existe · `500` error interno.

## API

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servidor |
| POST | `/api/users/register` | Registro |
| POST | `/api/users/login` | Inicio de sesión → `{ token, user }` |
| GET | `/api/users/me` | Usuario de la sesión |
| GET/POST | `/api/monsters` | Listar (con filtros) / crear |
| GET | `/api/monsters/geojson` | FeatureCollection con los mismos filtros |
| GET | `/api/monsters/near?lng=&lat=&maxDistance=` | Monstruos cercanos a un punto |
| GET/PATCH/DELETE | `/api/monsters/:id` | Detalle / editar / eliminar |
| GET/POST, GET/PATCH/DELETE `:id` | `/api/zonas` | CRUD de zonas (Polygon) |
| GET/POST, GET/PATCH/DELETE `:id` | `/api/categorias` | CRUD de categorías |
| GET/POST, GET/PATCH/DELETE `:id` | `/api/cazadores` | CRUD de cazadores |
| GET/POST, GET/PATCH/DELETE `:id` | `/api/avistamientos?estado=&monster=&cazador=` | CRUD de avistamientos |

Todas las rutas, salvo `health`, `register` y `login`, piden el header `Authorization: Bearer <token>`.

## Ejecutar localmente

Requisitos: Node.js 20 o superior y una base de MongoDB (Atlas o local).

```bash
# 1. backend
cd back
npm install
cp .env.example .env        # y pon tu MONGODB_URI y un JWT_SECRET
npm run seed                # carga los datos de prueba
npm run dev                 # http://localhost:3000

# 2. frontend (en otra terminal)
cd front
npm install
npm run dev                 # http://localhost:5173 (las peticiones /api van al backend por el proxy de Vite)
```

Versión de producción local (un solo servidor):

```bash
cd back
npm run build:front         # compila el frontend en front/dist
npm start                   # Express sirve la API y el frontend en http://localhost:3000
```

Pruebas automáticas de la API (63 casos; necesitan un MongoDB, por defecto `mongodb://127.0.0.1:27017/monsters_test`):

```bash
cd back
npm test                    # o TEST_MONGODB_URI=... npm test
```

### Usuario de prueba

| Correo | Contraseña |
|---|---|
| `profesor@monstruos.com` | `Prueba123` |

(Lo crea `npm run seed`, junto con 15 kaijus de Godzilla, Evangelion y Pacific Rim con su imagen (10 ya en movimiento), 3 zonas, 4 categorías, 4 cazadores y 8 avistamientos.)

## Despliegue (Render + MongoDB Atlas)

1. **Atlas**: crea el cluster, un usuario de base de datos y en *Network Access* permite `0.0.0.0/0`.
2. **Render** → *New Web Service* desde este repositorio (o usa el `render.yaml` incluido):
   - Root directory: `back`
   - Build command: `npm install && npm run build:front`
   - Start command: `npm start`
   - Variables de entorno: `MONGODB_URI`, `JWT_SECRET` (y `FRONTEND_ORIGINS` vacío)
3. Carga los datos una vez desde tu computadora, con la cadena de Atlas en `back/.env`: `npm run seed`.

El backend sirve el frontend compilado, así que una sola URL publica la app completa.
Si prefieres publicar el frontend aparte (Vercel o Netlify), define `VITE_API_URL` con la URL del backend y agrégala a `FRONTEND_ORIGINS`.
