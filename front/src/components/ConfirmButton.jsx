import { useEffect, useState } from "react"

// boton de dos pasos para acciones destructivas (sin window.confirm)
export default function ConfirmButton({ onConfirm, label = "Eliminar", confirmLabel = "¿Confirmar?", disabled, className = "" }) {
  const [armed, setArmed] = useState(false)

  // si no se confirma en 4 segundos, el boton vuelve a su estado normal
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])

  return (
    <button
      type="button"
      className={`btn btn-danger ${armed ? "armed" : ""} ${className}`}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        if (armed) {
          setArmed(false)
          onConfirm()
        } else {
          setArmed(true)
        }
      }}
    >
      {armed ? confirmLabel : label}
    </button>
  )
}
