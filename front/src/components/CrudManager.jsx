import { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "../api/client"
import { useToast } from "../context/ToastContext"
import HudPanel from "./HudPanel"
import Field from "./Field"
import ErrorList from "./ErrorList"
import ConfirmButton from "./ConfirmButton"

// CRUD generico (crear, listar, editar y eliminar) para las entidades de la vista de administracion.
// config:
//   endpoint   "/categorias"
//   singular   "categoría"
//   femenino   true si el sustantivo es femenino (para los mensajes)
//   fields     [{ name, label, type: text|textarea|select|color|checkbox|datetime, options, maxLength, required }]
//   columns    [{ label, render(item) }]
//   emptyForm  valores iniciales del formulario
//   toForm(item)        item del backend -> valores del formulario
//   toPayload(form)     valores del formulario -> body para POST/PATCH
//   searchText(item)    texto para el buscador rapido
export default function CrudManager({ config, onChanged }) {
  const toast = useToast()
  const { endpoint, singular, femenino, fields, columns, emptyForm, toForm, toPayload, searchText } = config
  const a = femenino ? "a" : "o" // registrada / registrado
  const Singular = capitalize(singular)

  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState([])
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState("")

  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    api(endpoint)
      .then((body) => active && setItems(body.data))
      .catch((error) => active && toast.error(error))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [endpoint, toast, reloadKey])

  const load = useCallback(() => setReloadKey((key) => key + 1), [])

  const visible = useMemo(() => {
    const text = query.trim().toLowerCase()
    if (!text) return items
    return items.filter((item) => searchText(item).toLowerCase().includes(text))
  }, [items, query, searchText])

  function resetForm() {
    setForm(emptyForm)
    setEditingId(null)
    setErrors([])
  }

  function startEdit(item) {
    setForm(toForm(item))
    setEditingId(item.id)
    setErrors([])
  }

  function validate() {
    return fields
      .filter((field) => field.required && String(form[field.name] ?? "").trim() === "")
      .map((field) => `El campo ${field.label.toLowerCase()} es obligatorio`)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const list = validate()
    setErrors(list)
    if (list.length) return

    setSaving(true)
    try {
      const payload = toPayload(form)
      if (editingId) {
        await api(`${endpoint}/${editingId}`, { method: "PATCH", body: payload })
        toast.success(`${Singular} actualizad${a} correctamente`)
      } else {
        await api(endpoint, { method: "POST", body: payload })
        toast.success(`${Singular} registrad${a} correctamente`)
      }
      resetForm()
      load()
      onChanged?.()
    } catch (error) {
      setErrors(error.messages || [error.message])
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(item) {
    try {
      await api(`${endpoint}/${item.id}`, { method: "DELETE" })
      toast.success(`${Singular} eliminad${a}`)
      if (editingId === item.id) resetForm()
      load()
      onChanged?.()
    } catch (error) {
      toast.error(error)
    }
  }

  const setField = (name, type) => (e) =>
    setForm({ ...form, [name]: type === "checkbox" ? e.target.checked : e.target.value })

  return (
    <div className="crud">
      <HudPanel
        title={editingId ? `Editar ${singular}` : `Nuev${a} ${singular}`}
        code={editingId ? "MODO EDICIÓN" : "MODO ALTA"}
        className={`crud-form-panel ${editingId ? "is-editing" : ""}`}
      >
        <form className="crud-form" onSubmit={handleSubmit} noValidate>
          {fields.map((field) => (
            <CrudField key={field.name} field={field} value={form[field.name]} onChange={setField(field.name, field.type)} />
          ))}

          <ErrorList errors={errors} />

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Guardando…" : editingId ? "Guardar cambios" : "Registrar"}
            </button>
            {editingId && (
              <button type="button" className="btn btn-ghost" onClick={resetForm} disabled={saving}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </HudPanel>

      <HudPanel
        title={`${config.title}`}
        code={`${visible.length}/${items.length} REGISTROS`}
        className="crud-table-panel"
        actions={
          <input
            type="search"
            className="crud-search"
            placeholder="Buscar…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={`Buscar en ${config.title}`}
          />
        }
      >
        <div className="table-scroll">
          <table className="hud-table">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column.label}>{column.label}</th>
                ))}
                <th className="actions-col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visible.length === 0 && (
                <tr>
                  <td colSpan={columns.length + 1} className="empty">
                    {loading ? "Cargando…" : "Sin registros"}
                  </td>
                </tr>
              )}
              {visible.map((item) => (
                <tr key={item.id} className={item.id === editingId ? "selected" : ""}>
                  {columns.map((column) => (
                    <td key={column.label} className={column.className}>
                      {column.render(item)}
                    </td>
                  ))}
                  <td className="actions-col">
                    <button type="button" className="btn btn-ghost" onClick={() => startEdit(item)}>
                      Editar
                    </button>
                    <ConfirmButton onConfirm={() => handleDelete(item)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </HudPanel>
    </div>
  )
}

function CrudField({ field, value, onChange }) {
  const label = field.required ? `${field.label} *` : field.label

  switch (field.type) {
    case "textarea":
      return (
        <Field label={label}>
          <textarea value={value} onChange={onChange} rows={3} maxLength={field.maxLength} />
        </Field>
      )
    case "select":
      return (
        <Field label={label}>
          <select value={value} onChange={onChange}>
            {field.placeholder !== undefined && <option value="">{field.placeholder}</option>}
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      )
    case "color":
      return (
        <Field label={label}>
          <div className="color-input">
            <input type="color" value={value} onChange={onChange} />
            <span className="mono">{value}</span>
          </div>
        </Field>
      )
    case "checkbox":
      return (
        <label className="check-field">
          <input type="checkbox" checked={value} onChange={onChange} />
          <span>{field.label}</span>
        </label>
      )
    case "datetime":
      return (
        <Field label={label}>
          <input type="datetime-local" value={value} onChange={onChange} />
        </Field>
      )
    default:
      return (
        <Field label={label}>
          <input value={value} onChange={onChange} maxLength={field.maxLength} placeholder={field.placeholder} />
        </Field>
      )
  }
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
