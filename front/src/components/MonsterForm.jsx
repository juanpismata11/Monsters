import { useMemo, useState } from "react"
import Field from "./Field"
import ErrorList from "./ErrorList"
import ImageInput from "./ImageInput"
import MovementFields from "./MovementFields"
import { VELOCIDAD_DEFAULT } from "../movement/patterns"
import { THREAT_LABELS } from "./threat"

const EMPTY_FORM = { name: "", especie: "", descripcion: "", nivelAmenaza: "3", categoria: "", imagen: "", patron: "estatico", velocidad: VELOCIDAD_DEFAULT }

// registro de una ubicacion exacta: nombre, descripcion, categoria y coordenadas (clic en el mapa)
export default function MonsterForm({ categorias, monsters, pickedPoint, onPickedPointChange, onCreate }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState([])
  const [saving, setSaving] = useState(false)

  // especies ya registradas como sugerencias
  const especies = useMemo(
    () => [...new Set(monsters.map((f) => f.properties.especie))].sort((a, b) => a.localeCompare(b, "es")),
    [monsters]
  )

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  // las coordenadas tambien se pueden escribir a mano
  const setCoord = (key) => (e) => {
    const value = e.target.value
    const next = { lat: pickedPoint?.lat ?? "", lng: pickedPoint?.lng ?? "", [key]: value === "" ? "" : Number(value) }
    onPickedPointChange(next.lat === "" && next.lng === "" ? null : next)
  }

  function validate() {
    const list = []
    if (form.name.trim().length < 2) list.push("El nombre debe contener por lo menos 2 caracteres")
    if (form.especie.trim().length < 2) list.push("La especie debe contener por lo menos 2 caracteres")
    if (!form.categoria) list.push("Selecciona una categoría")
    if (form.descripcion.trim().length < 2) list.push("La descripción debe contener por lo menos 2 caracteres")
    const { lat, lng } = pickedPoint || {}
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      list.push("Elige la ubicación haciendo clic en el mapa o escribe latitud y longitud")
    } else if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      list.push("Las coordenadas están fuera de rango")
    }
    return list
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const list = validate()
    setErrors(list)
    if (list.length) return

    setSaving(true)
    try {
      await onCreate({
        name: form.name,
        especie: form.especie,
        descripcion: form.descripcion,
        nivelAmenaza: Number(form.nivelAmenaza),
        categoria: form.categoria,
        imagen: form.imagen.trim(),
        movimiento: { patron: form.patron, velocidad: form.velocidad }, // la ruta la calcula el servidor
        location: { type: "Point", coordinates: [pickedPoint.lng, pickedPoint.lat] }, // GeoJSON: [lng, lat]
      })
      setForm({ ...EMPTY_FORM, categoria: form.categoria, patron: form.patron, velocidad: form.velocidad })
    } catch (error) {
      setErrors(error.messages || [error.message])
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="monster-form" onSubmit={handleSubmit} noValidate>
      <p className={`pick-status ${pickedPoint ? "ready" : ""}`}>
        {pickedPoint ? "◉ Punto fijado en el mapa" : "○ Haz clic en el mapa para fijar la ubicación"}
      </p>

      <Field label="Nombre">
        <input value={form.name} onChange={setField("name")} maxLength={80} placeholder="Ej. Kraken del Palote" />
      </Field>

      <div className="row-2">
        <Field label="Especie">
          <input value={form.especie} onChange={setField("especie")} list="especies" maxLength={80} />
          <datalist id="especies">
            {especies.map((especie) => (
              <option key={especie} value={especie} />
            ))}
          </datalist>
        </Field>

        <Field label="Categoría">
          <select value={form.categoria} onChange={setField("categoria")}>
            <option value="">Selecciona…</option>
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="Descripción">
        <textarea value={form.descripcion} onChange={setField("descripcion")} rows={3} maxLength={400} />
      </Field>

      {/* div y no label: el campo tiene varios controles (URL, subir, quitar) */}
      <div className="field">
        <span className="field-label">Imagen (URL o archivo)</span>
        <ImageInput value={form.imagen} onChange={(imagen) => setForm((f) => ({ ...f, imagen }))} alt={form.name || "Monstruo"} />
      </div>

      <Field label={`Nivel de amenaza: ${form.nivelAmenaza} · ${THREAT_LABELS[form.nivelAmenaza]}`}>
        <input type="range" min={1} max={5} step={1} value={form.nivelAmenaza} onChange={setField("nivelAmenaza")} />
      </Field>

      <MovementFields
        patron={form.patron}
        velocidad={form.velocidad}
        onChange={(mov) => setForm((f) => ({ ...f, ...mov }))}
      />

      <div className="row-2">
        <Field label="Latitud">
          <input type="number" step="any" value={pickedPoint?.lat ?? ""} onChange={setCoord("lat")} />
        </Field>
        <Field label="Longitud">
          <input type="number" step="any" value={pickedPoint?.lng ?? ""} onChange={setCoord("lng")} />
        </Field>
      </div>

      <ErrorList errors={errors} />

      <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
        {saving ? "Registrando…" : "Registrar monstruo"}
      </button>
    </form>
  )
}
