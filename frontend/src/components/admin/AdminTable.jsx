import { useI18n } from '../../i18n/LocaleContext'

export default function AdminTable({ columns, rows, empty, rowKey }) {
  const { t } = useI18n()
  const emptyText = empty === undefined ? t('adminShell.table.empty') : empty

  return (
    <div className="overflow-x-auto rounded-xl border border-ink/10">
      <table className="w-full min-w-[48rem] border-collapse text-left text-sm">
        <thead className="bg-ink/5 font-mono text-[11px] uppercase tracking-wider text-ink/55">
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col" className="px-3 py-2">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ink/10 bg-paper">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-3 py-8 text-center text-ink/60">
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr key={rowKey ? rowKey(row) : row.id ?? index}>
                {columns.map((column) => (
                  <td key={column.key} className="px-3 py-2 align-middle">
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
