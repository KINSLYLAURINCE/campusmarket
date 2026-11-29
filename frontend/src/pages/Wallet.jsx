import { useCallback, useEffect, useState } from 'react'
import { ArrowDownLeft, ArrowUpRight, Plus, ShieldCheck, Wallet as WalletIcon } from 'lucide-react'
import Modal from '../components/Modal'
import StatePanel from '../components/StatePanel'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { createIdempotencyKey, getWallet, topUpWallet } from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import { t, useLocaleRefresh } from '../i18n/LocaleContext'

const presets = [5000, 10000, 25000, 50000]

export default function WalletPage() {
  useLocaleRefresh()
  const { wallet: authWallet, refresh, notify } = useAuth()
  const [wallet, setWallet] = useState(authWallet)
  const [transactions, setTransactions] = useState([])
  const [state, setState] = useState('loading')
  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('10000')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState('')
  const [busy, setBusy] = useState(false)
  const [topUpKey, setTopUpKey] = useState(() => createIdempotencyKey())

  const load = useCallback(
    async function load(isRetry = false) {
      try {
        const result = await getWallet()
        setWallet(result.data)
        setTransactions(result.data.transactions || [])
        setState('ready')
      } catch (apiError) {
        if (!isRetry && apiError.status === 401) {
          const authenticated = await refresh()

          if (!authenticated) {
            setLoadError(t('wallet.errors.sessionExpired'))
            setState('error')
            return
          }

          return load(true)
        }

        const detail = apiError.status
          ? t('wallet.errors.requestFailedWithStatus', {
              message: apiError.message || t('wallet.errors.requestFailed'),
              status: apiError.status,
            })
          : apiError.message || t('wallet.errors.connection')
        setLoadError(detail)
        setState('error')
      }
    },
    [refresh],
  )

  useEffect(() => {
    load()
  }, [load])

  async function confirmTopUp() {
    const value = Number(amount)
    if (!Number.isInteger(value) || value < 500 || value > 1000000) {
      setError(t('wallet.errors.invalidAmount'))
      return
    }

    setError('')
    setBusy(true)
    try {
      await topUpWallet(value, topUpKey)
      await refresh()
      await load()
      notify(t('wallet.toasts.topUpAdded', { amount: formatMoney(value) }))
      setOpen(false)
    } catch (apiError) {
      notify(apiError.message || t('wallet.errors.topUp'), 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber">{t('wallet.header.eyebrow')}</p>
        <h1 className="mt-2 text-3xl font-bold">{t('wallet.header.title')}</h1>
        <p className="mt-2 text-sm text-ink/65">{t('wallet.header.subtitle')}</p>
      </header>

      {state === 'loading' && <StatePanel variant="loading" />}
      {state === 'error' && (
        <StatePanel
          variant="error"
          title={t('wallet.errors.loadTitle')}
          message={loadError || t('wallet.errors.connection')}
          onRetry={() => {
            setLoadError('')
            setState('loading')
            load()
          }}
        />
      )}

      {state === 'ready' && (
        <>
          <section className="slip overflow-hidden bg-ink p-6 text-chalk sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber">{t('wallet.balance.label')}</p>
                <p className="mt-3 font-display text-4xl font-bold tabular sm:text-5xl">
                  {formatMoney(wallet?.balance_xaf || 0)}
                </p>
                <p className="mt-2 font-mono text-xs text-chalk/55">{t('wallet.balance.currency', { currency: wallet?.currency || 'XAF' })}</p>
              </div>
              <button
                type="button"
                className="btn btn-amber"
                onClick={() => {
                  setTopUpKey(createIdempotencyKey())
                  setOpen(true)
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                {t('wallet.actions.topUp')}
              </button>
            </div>
            <p className="mt-8 flex items-center gap-2 text-xs text-chalk/60">
              <ShieldCheck className="h-4 w-4 text-amber" aria-hidden="true" />
              {t('wallet.balance.auditNote')}
            </p>
          </section>

          <section className="slip p-6">
            <h2 className="text-lg font-bold">{t('wallet.ledger.title')}</h2>
            <div className="mt-4 overflow-hidden rounded-xl border border-ink/10">
              {transactions.length === 0 ? (
                <p className="p-6 text-sm text-ink/60">{t('wallet.ledger.empty')}</p>
              ) : (
                <ul className="divide-y divide-ink/10">
                  {transactions.map((item) => {
                    const incoming = item.amount_xaf > 0
                    const Icon = incoming ? ArrowDownLeft : ArrowUpRight
                    const typeKey = `wallet.ledger.type.${item.type}`
                    const typeLabel = t(typeKey)
                    return (
                      <li key={item.id} className="flex flex-wrap items-center gap-3 bg-paper px-4 py-3">
                        <span className={`grid h-9 w-9 place-items-center rounded-full ${incoming ? 'bg-blue/10 text-blue' : 'bg-alert/10 text-alert'}`}>
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold capitalize">{typeLabel === typeKey ? item.type : typeLabel}</p>
                          <p className="font-mono text-[11px] text-ink/50">{item.reference}</p>
                        </div>
                        <span className="font-mono text-xs text-ink/50">{formatDate(item.created_at)}</span>
                        <span className={`font-mono text-sm font-bold tabular ${incoming ? 'text-blue' : 'text-alert'}`}>
                          {incoming ? '+' : ''}
                          {formatMoney(item.amount_xaf)}
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>
        </>
      )}

      <Modal
        open={open}
        title={t('wallet.modal.title')}
        description={t('wallet.modal.description')}
        onClose={() => !busy && setOpen(false)}
        footer={
          <>
            <button type="button" className="btn border border-ink/15" onClick={() => setOpen(false)} disabled={busy}>
              {t('wallet.actions.cancel')}
            </button>
            <button type="button" className="btn btn-amber" onClick={confirmTopUp} disabled={busy}>
              {busy ? t('wallet.actions.adding') : t('wallet.actions.add', { amount: formatMoney(Number(amount) || 0) })}
            </button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {presets.map((preset) => (
              <button
                key={preset}
                type="button"
                className={`min-h-[42px] rounded-lg border px-3 font-mono text-sm font-bold ${Number(amount) === preset ? 'border-ink bg-ink text-chalk' : 'border-ink/15 bg-paper'}`}
                onClick={() => {
                  setAmount(String(preset))
                  setError('')
                }}
              >
                {formatMoney(preset)}
              </button>
            ))}
          </div>
          <Field label={t('wallet.modal.customAmount')} name="topup-amount" error={error}>
            <input
              id="topup-amount"
              name="topup-amount"
              type="number"
              min="500"
              step="500"
              className="field font-mono tabular"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value)
                setError('')
              }}
            />
          </Field>
          <p className="flex items-center gap-2 text-xs text-ink/55">
            <WalletIcon className="h-4 w-4" aria-hidden="true" />
            {t('wallet.modal.simulated')}
          </p>
        </div>
      </Modal>
    </div>
  )
}
