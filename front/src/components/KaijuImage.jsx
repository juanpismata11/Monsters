import { useState } from "react"

// imagen de un monstruo (URL externa o data URL guardada en MongoDB).
// referrerPolicy="no-referrer": algunas wikis (Fandom) bloquean imagenes enlazadas desde otro sitio.
// Si la imagen no existe o falla al cargar se muestra un recuadro "SIN IMAGEN".
export default function KaijuImage({ src, alt, className = "", onLoad }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = !src || failedSrc === src

  if (failed) {
    return (
      <div className={`kaiju-img kaiju-img-empty ${className}`} role="img" aria-label={`${alt}: sin imagen`}>
        <span>{src ? "IMAGEN NO DISPONIBLE" : "SIN IMAGEN"}</span>
      </div>
    )
  }

  return (
    <img
      className={`kaiju-img ${className}`}
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onLoad={onLoad}
      onError={() => {
        setFailedSrc(src)
        onLoad?.()
      }}
    />
  )
}
