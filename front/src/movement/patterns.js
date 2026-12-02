// opciones de movimiento para formularios y etiquetas
export const PATRONES = [
  { value: "estatico", label: "Estático", hint: "Se queda en el punto reportado" },
  { value: "oceano", label: "Hacia el océano", hint: "Avanza por carreteras hasta la costa más cercana" },
  { value: "patrulla", label: "Patrulla urbana", hint: "Recorre en bucle las calles cercanas" },
  { value: "deambular", label: "Deambular", hint: "Se aleja 8-15 km en una dirección al azar" },
]

export const PATRON_LABEL = Object.fromEntries(PATRONES.map((p) => [p.value, p.label]))

export const VELOCIDADES = [
  { value: 5, label: "5 km/h · sigiloso" },
  { value: 15, label: "15 km/h · caminata" },
  { value: 40, label: "40 km/h · avance kaiju" },
  { value: 120, label: "120 km/h · carrera" },
  { value: 600, label: "600 km/h · simulación rápida" },
]

export const VELOCIDAD_DEFAULT = 40

// opciones del select incluyendo una velocidad que no este en la lista (p. ej. del seed o la API)
export function speedOptions(current) {
  if (!current || VELOCIDADES.some((v) => v.value === current)) return VELOCIDADES
  return [...VELOCIDADES, { value: current, label: `${current} km/h` }].sort((a, b) => a.value - b.value)
}

export function formatKm(meters) {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(meters < 10000 ? 2 : 1)} km`
}

export function formatDuration(ms) {
  const totalMin = Math.round(ms / 60000)
  if (totalMin < 1) return "< 1 min"
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m} min`
  if (h < 24) return `${h} h ${m} min`
  return `${Math.floor(h / 24)} d ${h % 24} h`
}
