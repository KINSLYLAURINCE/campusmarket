import { CheckCircle2, Info, XCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Toast() {
  const { notice } = useAuth()

  if (!notice) return null

  const isError = notice.tone === 'error'
  const Icon = isError ? XCircle : notice.tone === 'info' ? Info : CheckCircle2

  return (
    <div
      className="pointer-events-none fixed bottom-24 right-4 z-[60] max-w-[min(24rem,calc(100vw-2rem))] sm:bottom-6"
      role="status"
      aria-live="polite"
    >
      <div className="slip flex items-start gap-3 border-ink/15 bg-ink px-4 py-3 text-chalk shadow-xl">
        <Icon
          className={`mt-0.5 h-5 w-5 shrink-0 ${isError ? 'text-alert' : 'text-amber'}`}
          aria-hidden="true"
        />
        <span className="text-sm font-semibold leading-snug">{notice.message}</span>
      </div>
    </div>
  )
}
