import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, User } from 'lucide-react'
import Field from '../components/Field'
import { Reveal } from '../components/motion/Reveal'
import { useAuth } from '../context/AuthContext'
import { t, useLocaleRefresh } from '../i18n/LocaleContext'

export default function Auth() {
  useLocaleRefresh()
  const location = useLocation()
  const navigate = useNavigate()
  const { login, register, verifyLoginOtp } = useAuth()
  const [mode, setMode] = useState(location.pathname === '/register' ? 'register' : 'login')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', password_confirmation: '', otp: '' })
  const [otpChallenge, setOtpChallenge] = useState(null)
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const otpRequestIdRef = useRef(0)
  const busyRef = useRef(false)
  const otpInputRef = useRef(null)

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function switchMode(next) {
    otpRequestIdRef.current += 1
    busyRef.current = false
    setBusy(false)
    setMode(next)
    setOtpChallenge(null)
    setErrors({})
  }

  function cancelVerification() {
    otpRequestIdRef.current += 1
    busyRef.current = false
    setBusy(false)
    setOtpChallenge(null)
    setForm((current) => ({ ...current, otp: '' }))
    setErrors({})
  }

  useEffect(() => {
    if (!otpChallenge) return
    otpInputRef.current?.focus()
    otpInputRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  }, [otpChallenge])

  async function submit(event) {
    event.preventDefault()
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setErrors({})

    try {
      if (mode === 'login') {
        const result = await login({ email: form.email, password: form.password })

        if (result?.two_factor_required) {
          setOtpChallenge({
            email: result.email || form.email,
            message: t('auth.twoFactor.defaultSentMessage'),
            demoOtp: result.dev_otp || '',
          })
          return
        }
      } else {
        await register(form)
      }

      navigate(location.state?.from || '/', { replace: true })
    } catch (error) {
      setErrors(error.errors || {})
      setErrors((current) => ({ ...current, form: error.message }))
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  async function verifyOtp(event) {
    event.preventDefault()
    if (busyRef.current) return
    busyRef.current = true
    const requestId = ++otpRequestIdRef.current
    setBusy(true)
    setErrors({})

    try {
      await verifyLoginOtp({ email: otpChallenge.email, otp: form.otp })
      if (requestId !== otpRequestIdRef.current) return

      navigate(location.state?.from || '/', { replace: true })
    } catch (error) {
      if (requestId !== otpRequestIdRef.current) return

      setErrors(error.errors || {})
      setErrors((current) => ({
        ...current,
        form: error?.errors?.otp?.[0] ? t('api.errors.invalidOtp') : error.message,
      }))
    } finally {
      if (requestId === otpRequestIdRef.current) {
        busyRef.current = false
        setBusy(false)
      }
    }
  }

  const isRegister = mode === 'register'

  return (
    <Reveal zoom className="mx-auto max-w-5xl pt-16 sm:pt-20">
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden flex-col justify-between overflow-hidden rounded-[14px] border border-chalk/20 bg-chalk/10 p-8 text-chalk shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)] backdrop-blur-md lg:flex">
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
      </section>

      <section className="slip p-6 sm:p-8">
        <div className="mb-6 flex gap-2" role="tablist" aria-label={t('auth.tabs.ariaLabel')}>
          <button
            type="button"
            role="tab"
            aria-selected={!isRegister}
            disabled={busy}
            className={`min-h-[42px] flex-1 rounded-lg text-sm font-bold ${!isRegister ? 'bg-ink text-chalk' : 'bg-ink/5 text-ink/60'}`}
            onClick={() => {
              switchMode('login')
              navigate('/login', { replace: true })
            }}
          >
            {t('auth.tabs.signIn')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isRegister}
            disabled={busy}
            className={`min-h-[42px] flex-1 rounded-lg text-sm font-bold ${isRegister ? 'bg-ink text-chalk' : 'bg-ink/5 text-ink/60'}`}
            onClick={() => {
              switchMode('register')
              navigate('/register', { replace: true })
            }}
          >
            {t('auth.tabs.createAccount')}
          </button>
        </div>

        <h2 className="text-2xl font-bold">
          {otpChallenge ? t('auth.twoFactor.title') : isRegister ? t('auth.form.joinTitle') : t('auth.form.welcomeTitle')}
        </h2>
        <p className="mt-1 text-sm text-ink/60">
          {otpChallenge
            ? t('auth.twoFactor.subtitle')
            : isRegister
              ? t('auth.form.registerSubtitle')
              : t('auth.form.loginSubtitle')}
        </p>

        {errors.form && (
          <p className="mt-4 rounded-lg border border-alert/30 bg-alert/10 px-3 py-2 text-sm font-semibold text-alert" role="alert">
            {errors.form}
          </p>
        )}

        {otpChallenge ? (
          <form onSubmit={verifyOtp} className="mt-6 space-y-4">
            <p className="rounded-lg border border-blue/30 bg-blue/10 px-3 py-2 text-sm font-semibold text-blue" role="status">
              {otpChallenge.message}
            </p>
            <p className="text-sm text-ink/60">
              {t('auth.twoFactor.description', { email: otpChallenge.email })}
            </p>
            {otpChallenge.demoOtp && (
              <p className="font-mono text-xs font-bold text-ink/70">
                {t('auth.twoFactor.demoCode')} {otpChallenge.demoOtp}
              </p>
            )}

            <Field label={t('auth.twoFactor.verificationCode')} name="otp" hint={t('auth.twoFactor.otpHint')} error={errors.otp?.[0]}>
              <input
                ref={otpInputRef}
                id="otp"
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                className="field text-center font-mono text-lg tracking-[0.4em]"
                value={form.otp}
                onChange={(event) => update('otp', event.target.value.replace(/\D/g, '').slice(0, 6))}
                aria-invalid={Boolean(errors.otp)}
                required
              />
            </Field>

            <button type="submit" className="btn btn-amber w-full" disabled={busy}>
              {busy ? t('auth.twoFactor.verifying') : t('auth.twoFactor.verify')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="text-sm font-bold text-blue hover:underline" disabled={busy} onClick={cancelVerification}>
              {t('auth.twoFactor.backToSignIn')}
            </button>
          </form>
        ) : (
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
        )}

        <p className="mt-5 text-center text-xs text-ink/55">
          {t('auth.form.justBrowsing')}{' '}
          <Link to="/" className="font-bold text-blue hover:underline">
            {t('auth.form.returnToBoard')}
          </Link>
        </p>
      </section>
    </div>
    </Reveal>
  )
}
