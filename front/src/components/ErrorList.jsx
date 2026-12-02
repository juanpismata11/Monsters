// lista de mensajes de error de validacion
export default function ErrorList({ errors }) {
  if (!errors?.length) return null

  return (
    <ul className="error-list" role="alert">
      {errors.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  )
}
