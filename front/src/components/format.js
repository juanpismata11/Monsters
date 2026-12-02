// formatos de fecha y coordenadas para tablas y popups
const dateTimeFormat = new Intl.DateTimeFormat("es-MX", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
})

export function formatDateTime(value) {
  if (!value) return "—"
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? "—" : dateTimeFormat.format(date)
}

export function formatCoord(value) {
  return typeof value === "number" ? value.toFixed(5) : "—"
}

// ISO -> valor para <input type="datetime-local"> (hora local)
export function toDateTimeLocal(value) {
  if (!value) return ""
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}
