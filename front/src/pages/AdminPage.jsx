import { useCallback, useEffect, useMemo, useState } from "react"
import { api } from "../api/client"
import { useToast } from "../context/ToastContext"
import CrudManager from "../components/CrudManager"
import { formatDateTime, toDateTimeLocal } from "../components/format"

const RANGOS = ["Novato", "Veterano", "Elite", "Leyenda"]
const ESTADOS = [
  { value: "pendiente", label: "Pendiente" },
  { value: "verificado", label: "Verificado" },
  { value: "descartado", label: "Descartado" },
]

// ---------- configuracion de cada CRUD ----------

const categoriasConfig = {
  title: "Categorías",
  singular: "categoría",
  femenino: true,
  endpoint: "/categorias",
  emptyForm: { name: "", descripcion: "", color: "#2de2e6" },
  fields: [
    { name: "name", label: "Nombre", type: "text", required: true, maxLength: 50 },
    { name: "descripcion", label: "Descripción", type: "textarea", maxLength: 300 },
    { name: "color", label: "Color en el mapa", type: "color" },
  ],
  columns: [
    {
      label: "Nombre",
      render: (c) => (
        <span className="chip" style={{ "--chip": c.color }}>
          {c.name}
        </span>
      ),
    },
    { label: "Descripción", className: "desc", render: (c) => c.descripcion || "—" },
    { label: "Monstruos", className: "mono", render: (c) => c.totalMonstruos },
    { label: "Actualizado", className: "mono nowrap", render: (c) => formatDateTime(c.updatedAt) },
  ],
  toForm: (c) => ({ name: c.name, descripcion: c.descripcion || "", color: c.color }),
  toPayload: (f) => ({ name: f.name, descripcion: f.descripcion, color: f.color }),
  searchText: (c) => `${c.name} ${c.descripcion}`,
}

const cazadoresConfig = {
  title: "Cazadores",
  singular: "cazador",
  endpoint: "/cazadores",
  emptyForm: { name: "", especialidad: "", rango: "Novato", telefono: "", activo: true },
  fields: [
    { name: "name", label: "Nombre", type: "text", required: true, maxLength: 80 },
    { name: "especialidad", label: "Especialidad", type: "text", required: true, maxLength: 80 },
    { name: "rango", label: "Rango", type: "select", options: RANGOS.map((r) => ({ value: r, label: r })) },
    { name: "telefono", label: "Teléfono", type: "text", maxLength: 20, placeholder: "477 555 0000" },
    { name: "activo", label: "En servicio activo", type: "checkbox" },
  ],
  columns: [
    { label: "Nombre", className: "strong", render: (c) => c.name },
    { label: "Especialidad", render: (c) => c.especialidad },
    { label: "Rango", render: (c) => <span className={`rank rank-${c.rango.toLowerCase()}`}>{c.rango}</span> },
    { label: "Teléfono", className: "mono nowrap", render: (c) => c.telefono || "—" },
    {
      label: "Estado",
      render: (c) => <span className={`state ${c.activo ? "state-ok" : "state-off"}`}>{c.activo ? "Activo" : "Inactivo"}</span>,
    },
    { label: "Avistamientos", className: "mono", render: (c) => c.totalAvistamientos },
  ],
  toForm: (c) => ({ name: c.name, especialidad: c.especialidad, rango: c.rango, telefono: c.telefono || "", activo: c.activo }),
  toPayload: (f) => ({ name: f.name, especialidad: f.especialidad, rango: f.rango, telefono: f.telefono, activo: f.activo }),
  searchText: (c) => `${c.name} ${c.especialidad} ${c.rango}`,
}

function avistamientosConfig(monsters, cazadores) {
  return {
    title: "Avistamientos",
    singular: "avistamiento",
    endpoint: "/avistamientos",
    emptyForm: { monster: "", cazador: "", fecha: toDateTimeLocal(new Date()), estado: "pendiente", notas: "" },
    fields: [
      {
        name: "monster",
        label: "Monstruo",
        type: "select",
        required: true,
        placeholder: "Selecciona…",
        options: monsters.map((m) => ({ value: m.id, label: `${m.name} (${m.especie})` })),
      },
      {
        name: "cazador",
        label: "Cazador",
        type: "select",
        required: true,
        placeholder: "Selecciona…",
        options: cazadores.map((c) => ({ value: c.id, label: `${c.name} · ${c.rango}` })),
      },
      { name: "fecha", label: "Fecha y hora", type: "datetime", required: true },
      { name: "estado", label: "Estado", type: "select", options: ESTADOS },
      { name: "notas", label: "Notas", type: "textarea", maxLength: 400 },
    ],
    columns: [
      { label: "Fecha", className: "mono nowrap", render: (a) => formatDateTime(a.fecha) },
      { label: "Monstruo", className: "strong", render: (a) => a.monster?.name || "—" },
      { label: "Cazador", render: (a) => (a.cazador ? `${a.cazador.name} · ${a.cazador.rango}` : "—") },
      { label: "Estado", render: (a) => <span className={`state state-${a.estado}`}>{a.estado}</span> },
      { label: "Notas", className: "desc", render: (a) => a.notas || "—" },
      { label: "Registró", render: (a) => a.createdBy?.name || "—" },
    ],
    toForm: (a) => ({
      monster: a.monster?.id || "",
      cazador: a.cazador?.id || "",
      fecha: toDateTimeLocal(a.fecha),
      estado: a.estado,
      notas: a.notas || "",
    }),
    toPayload: (f) => ({
      monster: f.monster,
      cazador: f.cazador,
      fecha: new Date(f.fecha).toISOString(),
      estado: f.estado,
      notas: f.notas,
    }),
    searchText: (a) => `${a.monster?.name} ${a.cazador?.name} ${a.estado} ${a.notas}`,
  }
}

const TABS = [
  { id: "categorias", label: "Categorías", code: "CAT" },
  { id: "cazadores", label: "Cazadores", code: "HNT" },
  { id: "avistamientos", label: "Avistamientos", code: "SGT" },
]

// tercera vista: administracion de las entidades propias del proyecto
export default function AdminPage() {
  const toast = useToast()
  const [tab, setTab] = useState("categorias")
  const [monsters, setMonsters] = useState([])
  const [cazadores, setCazadores] = useState([])

  // opciones para los select de avistamientos (relaciones por referencia)
  const loadOptions = useCallback(() => {
    Promise.all([api("/monsters"), api("/cazadores")])
      .then(([m, c]) => {
        setMonsters(m.data)
        setCazadores(c.data)
      })
      .catch((error) => toast.error(error))
  }, [toast])

  useEffect(() => {
    loadOptions()
  }, [loadOptions, tab])

  const avistamientos = useMemo(() => avistamientosConfig(monsters, cazadores), [monsters, cazadores])
  const config = tab === "categorias" ? categoriasConfig : tab === "cazadores" ? cazadoresConfig : avistamientos

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div>
          <p className="kicker">CENTRO DE CONTROL</p>
          <h2>Administración</h2>
        </div>
        <div className="admin-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={tab === t.id ? "active" : ""}
              onClick={() => setTab(t.id)}
            >
              <small>{t.code}</small>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <CrudManager key={tab} config={config} onChanged={loadOptions} />
    </div>
  )
}
