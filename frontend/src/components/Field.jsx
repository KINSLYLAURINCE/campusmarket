export default function Field({ label, name, error, hint, children, ...props }) {
  const errorId = error ? `${name}-error` : undefined
  const hintId = hint ? `${name}-hint` : undefined

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-semibold text-ink/80">
        {label}
      </label>
      {children || (
        <input
          id={name}
          name={name}
          className="field"
          aria-invalid={Boolean(error)}
          aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
          {...props}
        />
      )}
      {hint && (
        <span id={hintId} className="text-xs text-ink/55">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} className="text-xs font-semibold text-alert" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
