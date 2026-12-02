// emblema propio de la app: mira de rastreo
export default function Logo({ size = 34 }) {
  return (
    <svg className="logo" width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="21" stroke="currentColor" strokeWidth="3" />
      <circle cx="32" cy="32" r="11" stroke="currentColor" strokeWidth="2" opacity=".55" />
      <path d="M32 4v15M32 45v15M4 32h15M45 32h15" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="32" r="4" fill="var(--amber)" />
    </svg>
  )
}
