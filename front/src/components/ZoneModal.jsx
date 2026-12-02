import { useState } from "react"
import Modal from "./Modal"
import Field from "./Field"
import ErrorList from "./ErrorList"
import { THREAT_LABELS, THREAT_LEVELS } from "./threat"

// nombre y datos de una zona recien trazada (o de una existente al editar)
export default function ZoneModal({ zona, geometry, onSave, onClose }) {
  const [form, setForm] = useState({
    name: zona?.name || "",
    descripcion: zona?.descripcion || "",
    nivelRiesgo: String(zona?.nivelRiesgo || 3),
  })
  const [errors, setErrors] = useState([])
  const [saving, setSaving] = useState(false)

  const ring = (geometry || zona?.geometry)?.coordinates?.[0] || []
  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    if (form.name.trim().length < 2) {
      setErrors(["El nombre de la zona debe contener por lo menos 2 caracteres"])
      return
    }

    setSaving(true)
    try {
      await onSave({ name: form.name, descripcion: form.descripcion, nivelRiesgo: Number(form.nivelRiesgo) })
    } catch (error) {
      setErrors(error.messages || [error.message])
      setSaving(false)
    }
  }

  return (
    <Modal title={zona ? "Editar zona" : "Nueva zona"} code={`${Math.max(ring.length - 1, 0)} VÉRTICES`} onClose={onClose}>
      <form className="zone-form" onSubmit={handleSubmit} noValidate>
        <Field label="Nombre de la zona">
          <input value={form.name} onChange={setField("name")} maxLength={80} autoFocus placeholder="Ej. Perímetro norte" />
        </Field>

        <Field label="Nivel de riesgo">
          <select value={form.nivelRiesgo} onChange={setField("nivelRiesgo")}>
            {THREAT_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level} · {THREAT_LABELS[level]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Descripción (opcional)">
          <textarea value={form.descripcion} onChange={setField("descripcion")} rows={2} maxLength={300} />
        </Field>

        <details className="coords-preview">
          <summary>Vértices [longitud, latitud]</summary>
          <ol>
            {ring.map(([lng, lat], index) => (
              <li key={index}>
                [{lng.toFixed(5)}, {lat.toFixed(5)}]
              </li>
            ))}
          </ol>
        </details>

        <ErrorList errors={errors} />

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Guardando…" : "Guardar zona"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>
            {zona ? "Cancelar" : "Descartar trazo"}
          </button>
        </div>
      </form>
    </Modal>
  )
}
