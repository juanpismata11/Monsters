import { useEffect, useRef, useState } from "react"
import { useMap } from "react-leaflet"
import ConfirmButton from "./ConfirmButton"
import ErrorList from "./ErrorList"
import ImageInput from "./ImageInput"
import KaijuImage from "./KaijuImage"
import MovementFields from "./MovementFields"
import MovementInfo from "./MovementInfo"
import { VELOCIDAD_DEFAULT } from "../movement/patterns"
import { THREAT_LABELS, threatColor } from "./threat"
import { formatCoord, formatDateTime } from "./format"

function toForm(properties) {
  return {
    name: properties.name,
    especie: properties.especie,
    descripcion: properties.descripcion,
    nivelAmenaza: String(properties.nivelAmenaza),
    categoria: properties.categoria?.id || "",
    imagen: properties.imagen || "",
    patron: properties.movimiento?.patron || "estatico",
    velocidad: properties.movimiento?.velocidad || VELOCIDAD_DEFAULT,
  }
}

// contenido del popup de un monstruo: ver, editar ahi mismo y eliminar ahi mismo
export default function MonsterPopup(props) {
  const rootRef = useRef(null)
  const map = useMap()
  const [resetKey, setResetKey] = useState(0)

  // al cerrar el popup se descarta la edicion a medias (vuelve al modo "ver")
  useEffect(() => {
    function handleClose(e) {
      if (e.popup.getElement()?.contains(rootRef.current)) setResetKey((key) => key + 1)
    }
    map.on("popupclose", handleClose)
    return () => map.off("popupclose", handleClose)
  }, [map])

  // React procesa el clic en el contenido del popup y puede reemplazar el boton pulsado
  // (Editar -> formulario). Cuando el clic sigue subiendo, Leaflet ve un elemento desconectado
  // y lo toma como clic en el mapa (cierra el popup y fija un punto). Por eso el clic se
  // detiene en el contenedor del popup, despues de que React ya lo atendio.
  useEffect(() => {
    const popup = rootRef.current?.closest(".leaflet-popup")
    if (!popup) return
    const stop = (e) => e.stopPropagation()
    popup.addEventListener("click", stop)
    return () => popup.removeEventListener("click", stop)
  }, [])

  return (
    <div ref={rootRef}>
      <MonsterPopupContent key={resetKey} {...props} />
    </div>
  )
}

function MonsterPopupContent({ feature, categorias, onUpdate, onDelete, onResize }) {
  const { properties } = feature
  const [lng, lat] = feature.geometry.coordinates

  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(() => toForm(properties))
  const [errors, setErrors] = useState([])
  const [busy, setBusy] = useState(false)

  // el popup de Leaflet necesita recalcular su tamaño cuando cambia el contenido.
  // (con ref: el popup se vuelve a pintar cada segundo cuando el monstruo se mueve y
  // update() en cada pintada haria que el mapa siguiera al popup aunque el usuario lo mueva)
  const resizeRef = useRef(onResize)
  useEffect(() => {
    resizeRef.current = onResize
  })
  useEffect(() => {
    resizeRef.current?.()
  }, [editing, errors])

  const setField = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  function startEdit() {
    setForm(toForm(properties))
    setErrors([])
    setEditing(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setBusy(true)
    setErrors([])
    try {
      const actual = properties.movimiento || { patron: "estatico" }
      const movementChanged = form.patron !== actual.patron || (form.patron !== "estatico" && form.velocidad !== actual.velocidad)
      await onUpdate(properties.id, {
        // solo si cambio: volver a mandar el mismo patron no reinicia la ruta, pero asi queda claro
        ...(movementChanged ? { movimiento: { patron: form.patron, velocidad: form.velocidad } } : {}),
        name: form.name,
        especie: form.especie,
        descripcion: form.descripcion,
        nivelAmenaza: Number(form.nivelAmenaza),
        categoria: form.categoria,
        imagen: form.imagen.trim(),
      })
      setEditing(false)
    } catch (error) {
      setErrors(error.messages || [error.message])
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    setBusy(true)
    try {
      await onDelete(properties.id, properties.name)
    } catch (error) {
      setErrors(error.messages || [error.message])
      setBusy(false)
    }
  }

  const color = threatColor(properties.nivelAmenaza)

  if (editing) {
    return (
      <form className="monster-popup" onSubmit={handleSave}>
        <p className="popup-kicker">EDITANDO REGISTRO</p>

        <label className="field">
          <span className="field-label">Nombre</span>
          <input value={form.name} onChange={setField("name")} maxLength={80} required />
        </label>

        <div className="row-2">
          <label className="field">
            <span className="field-label">Especie</span>
            <input value={form.especie} onChange={setField("especie")} maxLength={80} required />
          </label>
          <label className="field">
            <span className="field-label">Categoría</span>
            <select value={form.categoria} onChange={setField("categoria")} required>
              <option value="">Selecciona…</option>
              {categorias.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="field">
          <span className="field-label">
            Nivel de amenaza: {form.nivelAmenaza} · {THREAT_LABELS[form.nivelAmenaza]}
          </span>
          <input type="range" min={1} max={5} step={1} value={form.nivelAmenaza} onChange={setField("nivelAmenaza")} />
        </label>

        <div className="field">
          <span className="field-label">Imagen (URL o archivo)</span>
          <ImageInput value={form.imagen} onChange={(imagen) => setForm((f) => ({ ...f, imagen }))} alt={form.name} />
        </div>

        <MovementFields
          patron={form.patron}
          velocidad={form.velocidad}
          onChange={(mov) => setForm((f) => ({ ...f, ...mov }))}
        />

        <label className="field">
          <span className="field-label">Descripción</span>
          <textarea value={form.descripcion} onChange={setField("descripcion")} rows={3} maxLength={400} required />
        </label>

        <ErrorList errors={errors} />

        <div className="popup-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? "Guardando…" : "Guardar"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)} disabled={busy}>
            Cancelar
          </button>
        </div>
      </form>
    )
  }

  return (
    <div className="monster-popup">
      <KaijuImage src={properties.imagen} alt={properties.name} className="popup-img" onLoad={onResize} />
      <p className="popup-kicker" style={{ color }}>
        AMENAZA {properties.nivelAmenaza}/5 · {THREAT_LABELS[properties.nivelAmenaza]?.toUpperCase()}
      </p>
      <h4>{properties.name}</h4>
      <p className="popup-sub">
        <span className="chip" style={{ "--chip": properties.categoria?.color || "#2de2e6" }}>
          {properties.categoria?.name || "Sin categoría"}
        </span>
        <em>{properties.especie}</em>
      </p>
      <p className="popup-desc">{properties.descripcion}</p>

      <MovementInfo movimiento={properties.movimiento} live={feature.live} />

      <dl className="popup-data">
        <dt>Coordenadas</dt>
        <dd>
          {formatCoord(lat)}, {formatCoord(lng)}
        </dd>
        <dt>Registró</dt>
        <dd>{properties.createdBy?.name || "—"}</dd>
        <dt>Actualizado</dt>
        <dd>{formatDateTime(properties.updatedAt)}</dd>
      </dl>

      <ErrorList errors={errors} />

      <div className="popup-actions">
        <button type="button" className="btn btn-primary" onClick={startEdit} disabled={busy}>
          Editar
        </button>
        <ConfirmButton onConfirm={handleDelete} disabled={busy} confirmLabel="¿Eliminar?" />
      </div>
    </div>
  )
}
