export default function ToastBanner({ type, message, onDismiss }) {
  if (!message) return null
  const role = type === 'error' ? 'alert' : 'status'
  return (
    <div className={`toast toast--${type}`} role={role}>
      <span className="toast__text">{message}</span>
      {onDismiss ? (
        <button type="button" className="toast__close" onClick={onDismiss} aria-label="Закрыть уведомление">
          ×
        </button>
      ) : null}
    </div>
  )
}
