import { useState } from "react"

const EMPTY_FORM = { name: "", especie: "", descripcion: "", nivelAmenaza: "3" }

export default function MonsterForm({ categories, pickedPoint, onPickedPointChange, onCreated }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState([])
  const [success, setSuccess] = useState(null)
  const [saving, setSaving] = useState(false)

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // las coordenadas se pueden escribir a mano o elegir con clic en el mapa
  const setCoord = (key) => (e) => {
    const value = e.target.value
    const next = { lat: pickedPoint?.lat ?? "", lng: pickedPoint?.lng ?? "", [key]: value === "" ? "" : Number(value) }
    onPickedPointChange(next.lat === "" && next.lng === "" ? null : next)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setErrors([])
    setSuccess(null)

    const lat = pickedPoint?.lat
    const lng = pickedPoint?.lng

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setErrors(["Elige la ubicación haciendo clic en el mapa o escribe latitud y longitud"])
      return
    }

    setSaving(true)
    try {
      const res = await fetch("/api/monsters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          especie: form.especie,
          descripcion: form.descripcion,
          nivelAmenaza: Number(form.nivelAmenaza),
          location: { type: "Point", coordinates: [lng, lat] }, // GeoJSON: [lng, lat]
        }),
      })
      const body = await res.json().catch(() => null)

      if (!res.ok) {
        setErrors(body?.error?.details || [body?.error?.message || `Error ${res.status}`])
        return
      }

      setForm(EMPTY_FORM)
      setSuccess(`"${body.data.name}" se registró correctamente`)
      onCreated(body.data)
    } catch (err) {
      setErrors([`No se pudo conectar con el servidor (${err.message})`])
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <h3>Nuevo monstruo</h3>

      <div className="row">
        <label className="field">
          <span>Nombre</span>
          <input value={form.name} onChange={setField("name")} required minLength={2} maxLength={80} />
        </label>

        <label className="field">
          <span>Especie</span>
          <input
            value={form.especie}
            onChange={setField("especie")}
            list="especies"
            required
            minLength={2}
            maxLength={80}
          />
          <datalist id="especies">
            {categories.map((category) => <option key={category} value={category} />)}
          </datalist>
        </label>
      </div>

      <label className="field">
        <span>Descripción</span>
        <textarea
          value={form.descripcion}
          onChange={setField("descripcion")}
          required
          minLength={2}
          maxLength={400}
          rows={2}
        />
      </label>

      <label className="field">
        <span>Nivel de amenaza: {form.nivelAmenaza} / 5</span>
        <input type="range" min={1} max={5} step={1} value={form.nivelAmenaza} onChange={setField("nivelAmenaza")} />
      </label>

      <div className="row">
        <label className="field">
          <span>Latitud</span>
          <input type="number" step="any" min={-90} max={90} value={pickedPoint?.lat ?? ""} onChange={setCoord("lat")} />
        </label>
        <label className="field">
          <span>Longitud</span>
          <input type="number" step="any" min={-180} max={180} value={pickedPoint?.lng ?? ""} onChange={setCoord("lng")} />
        </label>
      </div>
      <p className="hint">Tip: haz clic en el mapa para llenar las coordenadas.</p>

      {errors.length > 0 && (
        <ul className="error">
          {errors.map((message) => <li key={message}>{message}</li>)}
        </ul>
      )}
      {success && <p className="success">{success}</p>}

      <button type="submit" className="primary" disabled={saving}>
        {saving ? "Guardando…" : "Registrar monstruo"}
      </button>
    </form>
  )
}
