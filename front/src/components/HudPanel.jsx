// panel con esquinas de "monitor": titulo, codigo opcional y acciones a la derecha
export default function HudPanel({ title, code, actions, className = "", children, as: Tag = "section" }) {
  return (
    <Tag className={`hud-panel ${className}`}>
      <span className="corner tl" />
      <span className="corner tr" />
      <span className="corner bl" />
      <span className="corner br" />
      {(title || actions) && (
        <header className="hud-panel-header">
          <h3>
            {title}
            {code && <small>{code}</small>}
          </h3>
          {actions && <div className="hud-panel-actions">{actions}</div>}
        </header>
      )}
      <div className="hud-panel-body">{children}</div>
    </Tag>
  )
}
