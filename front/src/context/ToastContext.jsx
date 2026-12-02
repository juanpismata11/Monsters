import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react"

// mensajes visibles de exito y error (esquina inferior derecha)
const ToastContext = createContext(null)

const DURATION_MS = 4500

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((toast) => toast.id !== id))
  }, [])

  const push = useCallback(
    (type, message, details = null) => {
      const id = nextId.current++
      setToasts((list) => [...list.slice(-3), { id, type, message, details }])
      setTimeout(() => dismiss(id), DURATION_MS + (details?.length || 0) * 1000)
    },
    [dismiss]
  )

  const value = useMemo(
    () => ({
      success: (message) => push("success", message),
      // acepta un texto o un ApiError (muestra sus detalles de validacion)
      error: (errorOrMessage) => {
        if (typeof errorOrMessage === "string") return push("error", errorOrMessage)
        const details = errorOrMessage?.details?.length ? errorOrMessage.details : null
        push("error", errorOrMessage?.message || "Ocurrio un error", details)
      },
    }),
    [push]
  )

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast-${toast.type}`} onClick={() => dismiss(toast.id)}>
            <span className="toast-tag">{toast.type === "success" ? "OK" : "ALERTA"}</span>
            <div>
              <p>{toast.message}</p>
              {toast.details && (
                <ul>
                  {toast.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error("useToast debe usarse dentro de <ToastProvider>")
  return context
}
