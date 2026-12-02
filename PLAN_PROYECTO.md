# Plan del proyecto final: estado actual

Revisión contra la rúbrica de **PROYECTO FINAL.pdf** (Aplicación de Sistemas Georreferenciados).
Instrucciones de uso, API y despliegue: ver [README.md](README.md).

## 1. Requisitos técnicos obligatorios

| Requisito | Estado | Dónde |
|---|---|---|
| Frontend con plantilla (React + Vite) | ✅ | `front/` |
| Leaflet (+ complemento para zonas) | ✅ | React-Leaflet + **Leaflet-Geoman** (`front/src/components/MapView.jsx`) |
| Backend con config, models, routes, services, middlewares, utils | ✅ | `back/src/` |
| MongoDB + Mongoose, Point y Polygon `[lng, lat]` con 2dsphere | ✅ | `monster.models.js`, `zona.models.js` |
| bcrypt, `.env` y `.env.example` sin datos reales | ✅ | `user.models.js`, `back/.env.example` |
| **Despliegue público** | ⏳ **Pendiente** | Falta la cadena de Atlas y la cuenta de Render (ver la sección 4) |

## 2. Rúbrica

| # | Requerimiento | Pts | Estado | Implementación |
|---|---|---|---|---|
| 1 | Inicio de sesión | 10 | ✅ | `/login`: bcrypt + JWT, mensaje "Correo o contraseña incorrectos" y `ProtectedRoute` en las vistas internas |
| 2 | Registro | 10 | ✅ | `/registro`: validación en el cliente y en el servidor, correo duplicado → 400 |
| 3 | 3 CRUD + relación por referencia | 10 | ✅ | Categorías, Cazadores y Avistamientos (`/admin`). Relaciones: monster→categoria, monster→user, avistamiento→monster/cazador/user (populate) |
| 4 | Registro de ubicaciones con clic | 5 | ✅ | Clic en el mapa → formulario → Point `[lng, lat]` → marcador con popup |
| 5 | Edición desde el popup | 5 | ✅ | `MonsterPopup.jsx` (modo editar dentro del popup) |
| 6 | Eliminación desde el popup | 5 | ✅ | Botón de dos pasos dentro del popup |
| 7 | Tabla en tiempo real | 10 | ✅ | Todos los campos menos el ID, categoría y usuario por nombre. Se refresca al crear, editar o eliminar y cada 20 s |
| 8 | Búsqueda y filtros en el backend | 10 | ✅ | `?search=&category=&nivelAmenaza=&zona=` (zona = `$geoWithin`) |
| 9 | Trazo de zonas | 15 | ✅ | Polígono o rectángulo → nombre → Polygon en MongoDB → se cargan al abrir → ver, filtrar, editar y eliminar |
| 10 | Diseño de interfaz (3 vistas) | 10 | ✅ | Acceso, mapa táctico y administración. Estilo de consola de vigilancia, avisos de éxito y error, responsivo |
| 11 | Estructura del backend | 10 | ✅ | Rutas delgadas, un servicio por entidad, validadores, AppError, 404 y errorHandler, códigos 200/201/400/401/404/500 |
| ★ | Extra: patrones de movimiento | — | ✅ | Rutas por calles (OSRM) guardadas como LineString; posición calculada por tiempo y velocidad, animada en el mapa |

## 3. Pruebas realizadas

- **API**: `npm test` en `back/`, con 63 casos (sesión, 401, CORS, validaciones, los 3 CRUD, Point y Polygon, `$geoWithin`, `$near`, integridad referencial y borrado en cascada). Todos pasan.
- **UI** (Chrome, en `http://localhost:3000`):
  - Validaciones de login y registro, correo duplicado, registro correcto, login y logout, sesión vencida y rutas protegidas.
  - Filtros solos y combinados, con el mapa y la tabla sincronizados.
  - Alta de un monstruo con clic en el mapa; edición y eliminación desde el popup, incluido un error del servidor dentro del popup.
  - Trazo de polígono y de rectángulo, persistencia tras recargar, y editar, filtrar, ver y eliminar zonas.
  - Los 3 CRUD de administración, incluidos los bloqueos por relaciones.
  - Diseño a 1526, 1000 y 760 px de ancho, sin errores en la consola.

## 4. Pendiente (lo tiene que hacer el equipo)

- [ ] **MongoDB Atlas**: crear el cluster y un usuario, permitir `0.0.0.0/0` y copiar la cadena a `back/.env` (`MONGODB_URI`).
- [ ] `npm run seed` contra Atlas, para cargar el usuario de prueba `profesor@monstruos.com` / `Prueba123` y sus datos.
- [ ] **Render**: crear un Web Service desde el repo (`render.yaml` incluido: root `back`, build `npm install && npm run build:front`, start `npm start`) y capturar `MONGODB_URI`.
- [ ] Probar la URL pública completa.
- [ ] Confirmar que el repositorio de GitHub es **público**.
- [ ] Que todos los integrantes conozcan el código (regla de "dominio del código") y tengan commits propios.
- [ ] **Reporte PDF**: portada, problemática, desarrollo paso a paso (estructura del backend y modelos, ver el README), capturas de cada fila de la rúbrica y una conclusión por integrante.
