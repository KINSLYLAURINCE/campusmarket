import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, User } from 'lucide-react'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import { t, useLocaleRefresh } from '../i18n/LocaleContext'

export default function Auth() {
  useLocaleRefresh()
  const location = useLocation()
  const navigate = useNavigate()
  const { login, register } = useAuth()
  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '' })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})

    try {
      if (mode === 'login') await login({ email: form.email, password: form.password })
      else await register(form)
      navigate(location.state?.from || '/', { replace: true })
    } catch (error) {
      setErrors(error.errors || {})
      setErrors((current) => ({ ...current, form: error.message }))
    } finally {
      setBusy(false)
    }
  }

  const isRegister = mode === 'register'

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="slip hidden flex-col justify-between overflow-hidden bg-ink p-8 text-chalk lg:flex">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber">{t('auth.login.kicker')}</p>
          <h1 className="mt-4 text-3xl font-bold leading-tight">
            {t('auth.login.title')}
          </h1>
        </div>
        <ul className="mt-10 space-y-4 text-sm text-chalk/75">
          <li className="flex gap-3">
            <span className="font-mono text-amber">01</span>
            {t('auth.login.stepPhoto')}
          </li>
          <li className="flex gap-3">
            <span className="font-mono text-amber">02</span>
            {t('auth.login.stepWallet')}
          </li>
          <li className="flex gap-3">
            <span className="font-mono text-amber">03</span>
            {t('auth.login.stepLedger')}
          </li>
        </ul>
        <p className="mt-10 font-mono text-xs text-chalk/45">{t('auth.login.course')}</p>
      </section>

      <section className="slip p-6 sm:p-8">
        <div className="mb-6 flex gap-2" role="tablist" aria-label={t('auth.tabs.ariaLabel')}>
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            className={`min-h-[42px] flex-1 rounded-lg text-sm font-bold ${!isRegister ? 'bg-ink text-chalk' : 'bg-ink/5 text-ink/60'}`}
            onClick={() => {
              setMode('login')
              navigate('/login', { replace: true })
            }}
          >
            {t('auth.tabs.signIn')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            className={`min-h-[42px] flex-1 rounded-lg text-sm font-bold ${isRegister ? 'bg-ink text-chalk' : 'bg-ink/5 text-ink/60'}`}
            onClick={() => {
              setMode('register')
              navigate('/register', { replace: true })
            }}
          >
            {t('auth.tabs.createAccount')}
          </button>
        </div>

        <h2 className="text-2xl font-bold">
          {isRegister ? t('auth.form.joinTitle') : t('auth.form.welcomeTitle')}
        </h2>
        <p className="mt-1 text-sm text-ink/60">
          {isRegister
            ? t('auth.form.registerSubtitle')
            : t('auth.form.loginSubtitle')}
        </p>

        {errors.form && (
          <p className="mt-4 rounded-lg border border-alert/30 bg-alert/10 px-3 py-2 text-sm font-semibold text-alert" role="alert">
            {errors.form}
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          {isRegister && (
            <Field label={t('auth.field.fullName')} name="name" autoComplete="name" value={form.name} error={errors.name?.[0]} onChange={(event) => update('name', event.target.value)}>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                <input id="name" name="name" className="field pl-10" autoComplete="name" value={form.name} onChange={(event) => update('name', event.target.value)} aria-invalid={Boolean(errors.name)} />
              </div>
            </Field>
          )}

          <Field label={t('auth.field.email')} name="email" error={errors.email?.[0]}>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
              <input id="email" name="email" type="email" className="field pl-10" autoComplete="email" value={form.email} onChange={(event) => update('email', event.target.value)} aria-invalid={Boolean(errors.email)} required />
            </div>
          </Field>

          {isRegister && (
            <Field label={t('auth.field.phone')} name="phone" hint={t('auth.field.phoneHint')} error={errors.phone?.[0]}>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                <input id="phone" name="phone" type="tel" className="field pl-10" autoComplete="tel" value={form.phone} onChange={(event) => update('phone', event.target.value)} aria-invalid={Boolean(errors.phone)} required />
              </div>
            </Field>
          )}

          <Field label={t('auth.field.password')} name="password" error={errors.password?.[0]}>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
              <input id="password" name="password" type={showPassword ? 'text' : 'password'} className="field pl-10 pr-11" autoComplete={isRegister ? 'new-password' : 'current-password'} value={form.password} onChange={(event) => update('password', event.target.value)} aria-invalid={Boolean(errors.password)} required />
              <button
                type="button"
                className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink/50 transition hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? t('auth.field.passwordHide') : t('auth.field.passwordShow')}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </Field>

          {isRegister && (
            <Field label={t('auth.field.confirmPassword')} name="password_confirmation" error={errors.password_confirmation?.[0]}>
              <div className="relative">
                <input id="password_confirmation" name="password_confirmation" type={showConfirmation ? 'text' : 'password'} className="field pr-11" autoComplete="new-password" value={form.password_confirmation} onChange={(event) => update('password_confirmation', event.target.value)} required />
                <button
                  type="button"
                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink/50 transition hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue"
                  onClick={() => setShowConfirmation((current) => !current)}
                  aria-label={showConfirmation ? t('auth.field.confirmationHide') : t('auth.field.confirmationShow')}
                  aria-pressed={showConfirmation}
                >
                  {showConfirmation ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </Field>
          )}

          {!isRegister && (
            <div className="text-right">
              <Link to="/forgot-password" className="text-sm font-bold text-blue hover:underline">
                {t('auth.form.forgotPassword')}
              </Link>
            </div>
          )}

          <button type="submit" className="btn btn-amber w-full" disabled={busy}>
            {busy ? t('auth.form.busy') : isRegister ? t('auth.form.createAccountSubmit') : t('auth.tabs.signIn')}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-ink/55">
          {t('auth.form.justBrowsing')}{' '}
          <Link to="/" className="font-bold text-blue hover:underline">
            {t('auth.form.returnToBoard')}
          </Link>
        </p>
      </section>
    </div>
  )
}
