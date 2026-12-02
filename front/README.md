# Centinela: frontend

React 19 + Vite + React-Leaflet + Leaflet-Geoman.

```bash
npm install
npm run dev      # http://localhost:5173 (proxy de /api a http://localhost:3000)
npm run build    # genera dist/, que sirve el backend en producción
npm run lint
```

## Estructura

```
src
├── api/client.js        fetch con token JWT y manejo de errores (ApiError)
├── context/             sesión (AuthContext) y notificaciones (ToastContext)
├── pages/
│   ├── AuthPage.jsx     inicio de sesión y registro
│   ├── MapPage.jsx      mapa + filtros + registro + zonas + tabla en vivo
│   └── AdminPage.jsx    CRUD de categorías, cazadores y avistamientos
└── components/          MapView, MonsterPopup, MonsterTable, CrudManager, ...
```

Variable opcional `VITE_API_URL`: solo hace falta si el frontend se publica separado del backend
(ver `.env.example`).
