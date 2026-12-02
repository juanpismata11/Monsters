import { useEffect, useState } from "react"

const pad = (n) => String(n).padStart(2, "0")

// reloj en vivo estilo consola
export default function Clock() {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const date = now.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }).toUpperCase()

  return (
    <div className="clock">
      <span className="clock-time">
        {pad(now.getHours())}:{pad(now.getMinutes())}:{pad(now.getSeconds())}
      </span>
      <span className="clock-date">{date}</span>
    </div>
  )
}
