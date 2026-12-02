import { useEffect } from "react"
import HudPanel from "./HudPanel"

export default function Modal({ title, code, onClose, children }) {
  // cerrar con Escape
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onMouseDown={(e) => e.stopPropagation()}>
        <HudPanel
          title={title}
          code={code}
          actions={
            <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Cerrar">
              ✕
            </button>
          }
        >
          {children}
        </HudPanel>
      </div>
    </div>
  )
}
