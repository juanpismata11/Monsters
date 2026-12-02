// Cliente unico para hablar con la API.
// - agrega el token JWT en el header Authorization
// - convierte las respuestas de error del backend en ApiError (status, message, details)
// - si el backend responde 401 con una sesion abierta, avisa para cerrar la sesion

// en produccion el backend sirve el frontend, asi que basta con rutas relativas (/api/...).
// Si el frontend se publica aparte (Vercel/Netlify) se define VITE_API_URL.
const API_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "")

export const TOKEN_KEY = "centinela_token"

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message)
    this.status = status
    this.details = details
  }

  // lista de mensajes para mostrar en pantalla
  get messages() {
    return this.details?.length ? this.details : [this.message]
  }
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export async function api(path, { method = "GET", body, signal } = {}) {
  const token = getToken()
  const headers = {}

  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (token) headers.Authorization = `Bearer ${token}`

  let res
  try {
    res = await fetch(`${API_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error.name === "AbortError") throw error
    throw new ApiError(0, "No se pudo conectar con el servidor")
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    if (res.status === 401 && token && unauthorizedHandler) unauthorizedHandler()

    throw new ApiError(
      res.status,
      data?.error?.message || `Error ${res.status}`,
      data?.error?.details || null
    )
  }

  return data
}

// arma ?a=1&b=2 solo con los valores que no estan vacios
export function toQueryString(params) {
  const search = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    const text = value === undefined || value === null ? "" : String(value).trim()
    if (text) search.set(key, text)
  })

  const query = search.toString()
  return query ? `?${query}` : ""
}
