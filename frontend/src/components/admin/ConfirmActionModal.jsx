import { useEffect, useRef } from 'react'
import { useI18n } from '../../i18n/LocaleContext'

export default function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel,
  tone = 'primary',
  busy = false,
  confirmDisabled = false,
  onConfirm,
  onClose,
  children,
}) {
  const { t } = useI18n()
  const dialogRef = useRef(null)
  const confirmText = confirmLabel === undefined ? t('adminShell.confirm.confirm') : confirmLabel

  useEffect(() => {
    if (!open) return undefined

    const previousFocus = document.activeElement
    dialogRef.current?.focus()

    return () => previousFocus?.focus?.()
  }, [open])

  useEffect(() => {
    if (!open) return undefined

    function handleKeyDown(event) {
      if (event.key === 'Escape' && !busy) onClose()
      if (event.key !== 'Tab') return

      const dialog = dialogRef.current
      const focusable = Array.from(
        dialog?.querySelectorAll(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
        ) || [],
      )

      if (!focusable.length) {
        event.preventDefault()
        dialog?.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (!dialog?.contains(document.activeElement)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target.focus()
        return
      }

      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, busy, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/45 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-lg rounded-2xl border border-ink/10 bg-paper p-6 shadow-2xl outline-none"
      >
        <h2 className="text-xl font-bold">{title}</h2>
        {description && <p className="mt-2 text-sm text-ink/65">{description}</p>}
        {children && <div className="mt-4 space-y-3">{children}</div>}
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            className="btn border border-ink/15"
            onClick={onClose}
            disabled={busy}
          >
            {t('adminShell.confirm.cancel')}
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'bg-alert text-white' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={busy || confirmDisabled}
          >
            {busy ? t('adminShell.confirm.working') : confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
