export default function Button({
  children,
  variant = 'primary',
  type = 'button',
  disabled,
  loading,
  className = '',
  ...rest
}) {
  const cls = ['btn', `btn--${variant}`, loading ? 'btn--pending' : '', className].filter(Boolean).join(' ')
  return (
    <button
      type={type}
      className={cls}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {children}
    </button>
  )
}
