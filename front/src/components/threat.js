// colores y etiquetas del nivel de amenaza (1 a 5)
export const THREAT_COLORS = {
  1: "#3cff9e",
  2: "#9be15d",
  3: "#ffc94a",
  4: "#ff8a3d",
  5: "#ff3b4e",
}

export const THREAT_LABELS = {
  1: "Mínima",
  2: "Baja",
  3: "Media",
  4: "Alta",
  5: "Crítica",
}

export const THREAT_LEVELS = [1, 2, 3, 4, 5]

export function threatColor(level) {
  return THREAT_COLORS[level] || "#5f8f96"
}
