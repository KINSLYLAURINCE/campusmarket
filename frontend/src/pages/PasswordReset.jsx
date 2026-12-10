import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Eye, EyeOff, KeyRound, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import Field from '../components/Field'
import { Reveal } from '../components/motion/Reveal'
import { useAuth } from '../context/AuthContext'
import { isMockMode, requestPasswordReset, resetPassword, verifyPasswordResetOtp } from '../lib/api'
import { t, useLocaleRefresh } from '../i18n/LocaleContext'

export default function PasswordReset() {
  useLocaleRefresh()
  const location = useLocation()
  const navigate = useNavigate()
  const { refresh, notify } = useAuth()
  const isForgot = location.pathname === '/forgot-password'
  const [step, setStep] = useState(isForgot ? 'request' : 'verify')
  const [form, setForm] = useState({
    email: location.state?.email || '',
    otp: '',
    password: '',
    password_confirmation: '',
  })
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [sentCode, setSentCode] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmation, setShowConfirmation] = useState(false)

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: undefined, form: undefined }))
  }

  function applyError(error) {
    setErrors(error.errors || {})
    setErrors((current) => ({ ...current, form: error.message }))
  }

  async function sendCode() {
    setBusy(true)
    setErrors({})

    try {
      const result = await requestPasswordReset({ email: form.email })

      setSentCode(result?.dev_otp || '')
      setMessage(result?.message || t('auth.reset.defaultSentMessage'))
      setStep('sent')
    } catch (error) {
      applyError(error)
    } finally {
      setBusy(false)
    }
  }

  async function submitRequest(event) {
    event.preventDefault()
    await sendCode()
  }

  async function verify(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})

    try {
      const result = await verifyPasswordResetOtp({
        email: form.email,
        otp: form.otp,
      })

      setMessage(result?.message || t('auth.reset.defaultVerifyMessage'))
      setStep('password')
    } catch (error) {
      applyError(error)
    } finally {
      setBusy(false)
    }
  }

  async function reset(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})

    try {
      const result = await resetPassword({
        email: form.email,
        otp: form.otp,
        password: form.password,
        password_confirmation: form.password_confirmation,
      })

      notify(result?.message || t('auth.reset.defaultResetMessage'))
      await refresh().catch(() => null)
      navigate('/login', { replace: true })
    } catch (error) {
      applyError(error)
    } finally {
      setBusy(false)
    }
  }

  const stepNumber = isForgot
    ? step === 'sent' ? 2 : 1
    : step === 'verify' ? 2 : 3
  const stepLabel = t('auth.reset.stepLabel', { step: stepNumber })

  return (
    <Reveal zoom className="mx-auto max-w-5xl pt-16 sm:pt-20">
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="hidden flex-col justify-between overflow-hidden rounded-[14px] border border-chalk/20 bg-chalk/10 p-8 text-chalk shadow-[0_24px_60px_-30px_rgba(0,0,0,0.6)] backdrop-blur-md lg:flex">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber">{t('auth.reset.kicker')}</p>
          <h1 className="mt-4 text-3xl font-bold leading-tight">
            {t('auth.reset.title')}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-chalk/70">
            {t('auth.reset.description')}
          </p>
        </div>
        <ol className="mt-10 space-y-4 text-sm text-chalk/75">
          <li className="flex gap-3">
            <span className="font-mono text-amber">01</span>
            {t('auth.reset.stepEmail')}
          </li>
          <li className="flex gap-3">
            <span className="font-mono text-amber">02</span>
            {t('auth.reset.stepCode')}
          </li>
          <li className="flex gap-3">
            <span className="font-mono text-amber">03</span>
            {t('auth.reset.stepPassword')}
          </li>
        </ol>
        <p className="mt-10 font-mono text-xs text-chalk/45">{t('auth.reset.footer')}</p>
      </section>

      <section className="slip p-6 sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-3">
          <span className="price-tag">{stepLabel}</span>
          <Link to="/login" className="text-sm font-bold text-blue hover:underline">
            {t('auth.reset.backToSignIn')}
          </Link>
        </div>

        <h2 className="text-2xl font-bold">
          {isForgot
            ? step === 'sent' ? t('auth.reset.inboxTitle') : t('auth.reset.forgotTitle')
            : step === 'verify' ? t('auth.reset.enterCodeTitle') : t('auth.reset.newPasswordTitle')}
        </h2>
        <p className="mt-1 text-sm text-ink/60">
          {isForgot
            ? step === 'sent'
              ? t('auth.reset.sentDescription')
              : t('auth.reset.requestDescription')
            : step === 'verify'
              ? t('auth.reset.verifyDescription')
              : t('auth.reset.passwordDescription')}
        </p>

        {errors.form && (
          <p className="mt-4 rounded-lg border border-alert/30 bg-alert/10 px-3 py-2 text-sm font-semibold text-alert" role="alert">
            {errors.form}
          </p>
        )}

        {isForgot && step === 'request' && (
          <form onSubmit={submitRequest} className="mt-6 space-y-4">
            <Field label={t('auth.field.email')} name="email" error={errors.email?.[0]} hint={t('auth.reset.emailHint')}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  className="field pl-10"
                  autoComplete="email"
                  value={form.email}
                  onChange={(event) => update('email', event.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  required
                />
              </div>
            </Field>
            <button type="submit" className="btn btn-amber w-full" disabled={busy}>
              {busy ? t('auth.reset.sendBusy') : t('auth.reset.sendCode')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {isForgot && step === 'sent' && (
          <div className="mt-6 space-y-4">
            <div className="rounded-xl border border-teal/30 bg-teal/10 p-4" role="status">
              <div className="flex items-start gap-3">
                <BadgeCheck className="mt-0.5 h-5 w-5 text-teal" aria-hidden="true" />
                <div>
                  <p className="font-bold">{t('auth.reset.codeSent')}</p>
                  <p className="mt-1 text-sm text-ink/70">{message}</p>
                </div>
              </div>
            </div>
            <p className="text-sm text-ink/65">
              {t('auth.reset.checkEmail')}{' '}
              <span className="font-semibold text-ink">{form.email}</span>
              {t('auth.reset.codeValidity')}
            </p>
            {isMockMode && sentCode && (
              <p className="rounded-lg border border-blue/25 bg-blue/10 px-3 py-2 text-sm text-blue">
                {t('auth.reset.demoCode')}{' '}
                <span className="font-mono font-semibold tracking-[0.2em]">{sentCode}</span>
              </p>
            )}
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => navigate('/reset-password', { state: { email: form.email } })}
            >
              {t('auth.reset.enterVerificationCode')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button type="button" className="btn w-full border border-ink/15" onClick={sendCode} disabled={busy}>
              {busy ? t('auth.reset.resendBusy') : t('auth.reset.resendCode')}
            </button>
          </div>
        )}

        {!isForgot && step === 'verify' && (
          <form onSubmit={verify} className="mt-6 space-y-4">
            {!location.state?.email && (
              <Field label={t('auth.field.email')} name="email" error={errors.email?.[0]}>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    className="field pl-10"
                    autoComplete="email"
                    value={form.email}
                    onChange={(event) => update('email', event.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    required
                  />
                </div>
              </Field>
            )}
            <Field label={t('auth.reset.verificationCode')} name="otp" error={errors.otp?.[0]} hint={t('auth.reset.otpHint')}>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                <input
                  id="otp"
                  name="otp"
                  className="field pl-10 text-center font-mono text-xl tracking-[0.4em]"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  pattern="[0-9]{6}"
                  value={form.otp}
                  onChange={(event) => update('otp', event.target.value.replace(/\D/g, '').slice(0, 6))}
                  aria-invalid={Boolean(errors.otp)}
                  required
                />
              </div>
            </Field>
            <button type="submit" className="btn btn-amber w-full" disabled={busy}>
              {busy ? t('auth.reset.verifyBusy') : t('auth.reset.verifyCode')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}

        {!isForgot && step === 'password' && (
          <form onSubmit={reset} className="mt-6 space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-teal/30 bg-teal/10 px-3 py-2 text-sm font-semibold text-teal" role="status">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              {t('auth.reset.codeVerified')}
            </div>
            <Field label={t('auth.reset.newPasswordField')} name="password" error={errors.password?.[0]}>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="field pl-10 pr-11"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(event) => update('password', event.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink/50 transition hover:text-ink"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? t('auth.reset.newPasswordHide') : t('auth.reset.newPasswordShow')}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </Field>
            <Field label={t('auth.reset.confirmNewPassword')} name="password_confirmation" error={errors.password_confirmation?.[0]}>
              <div className="relative">
                <input
                  id="password_confirmation"
                  name="password_confirmation"
                  type={showConfirmation ? 'text' : 'password'}
                  className="field pr-11"
                  autoComplete="new-password"
                  value={form.password_confirmation}
                  onChange={(event) => update('password_confirmation', event.target.value)}
                  aria-invalid={Boolean(errors.password_confirmation)}
                  required
                />
                <button
                  type="button"
                  className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-ink/50 transition hover:text-ink"
                  onClick={() => setShowConfirmation((current) => !current)}
                  aria-label={showConfirmation ? t('auth.field.confirmationHide') : t('auth.field.confirmationShow')}
                  aria-pressed={showConfirmation}
                >
                  {showConfirmation ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </Field>
            <button type="submit" className="btn btn-amber w-full" disabled={busy}>
              {busy ? t('auth.reset.resetBusy') : t('auth.reset.resetPassword')}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-ink/55">
          {t('auth.reset.needNewCode')}{' '}
          <Link to="/forgot-password" className="font-bold text-blue hover:underline">
            {t('auth.reset.startAgain')}
          </Link>
        </p>
      </section>
    </div>
    </Reveal>
  )
}
