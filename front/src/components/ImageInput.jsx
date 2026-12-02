import { useRef, useState } from "react"
import KaijuImage from "./KaijuImage"

const MAX_SIDE = 640 // px: la imagen subida se reduce antes de guardarla en MongoDB
const QUALITY = 0.82
const MAX_FILE_MB = 10

// reduce y comprime la imagen elegida y la devuelve como data URL (data:image/jpeg;base64,...)
function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error("El archivo no es una imagen válida"))
      img.onload = () => {
        const scale = Math.min(1, MAX_SIDE / Math.max(img.width, img.height))
        const canvas = document.createElement("canvas")
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext("2d")
        ctx.fillStyle = "#05090b" // fondo para imagenes con transparencia
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL("image/jpeg", QUALITY))
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
  })
}

// campo de imagen: pegar una URL o subir un archivo (que se guarda en MongoDB)
export default function ImageInput({ value, onChange, alt = "Vista previa" }) {
  const fileRef = useRef(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const isUpload = value.startsWith("data:")

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = "" // permite volver a elegir el mismo archivo
    if (!file) return
    setError("")
    if (!file.type.startsWith("image/")) return setError("Elige un archivo de imagen (PNG, JPG, WEBP o GIF)")
    if (file.size > MAX_FILE_MB * 1024 * 1024) return setError(`El archivo supera los ${MAX_FILE_MB} MB`)
    setBusy(true)
    try {
      onChange(await fileToDataUrl(file))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="image-input">
      <div className="image-input-row">
        <input
          type="url"
          value={isUpload ? "" : value}
          onChange={(e) => {
            setError("")
            onChange(e.target.value)
          }}
          placeholder={isUpload ? "Imagen subida (se guarda en MongoDB)" : "https://… URL de la imagen"}
          maxLength={2000}
        />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()} disabled={busy}>
          {busy ? "…" : "Subir"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleFile} />
      </div>

      {error && <p className="field-hint error-text">{error}</p>}

      {value && (
        <div className="image-input-preview">
          <KaijuImage src={value.trim()} alt={alt} />
          <div>
            <small>{isUpload ? `Archivo subido · ${Math.round((value.length * 3) / 4 / 1024)} KB` : "Desde URL"}</small>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange("")}>
              Quitar
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
