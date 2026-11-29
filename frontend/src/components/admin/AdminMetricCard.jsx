export default function AdminMetricCard({ label, value, hint }) {
  return (
    <div className="slip p-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-ink/55">{label}</p>
      <p className="mt-3 font-mono text-2xl font-bold text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink/55">{hint}</p>}
    </div>
  )
}
