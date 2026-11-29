import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../lib/api'
import { t } from '../i18n/LocaleContext'

const AuthContext = createContext(null)
const SESSION_RETRY_DELAY_MS = 50

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [wallet, setWallet] = useState(null)
  const [status, setStatus] = useState('loading')
  const [notice, setNotice] = useState(null)
  const refreshIdRef = useRef(0)

  const notify = useCallback((message, tone = 'success') => {
    setNotice({ id: Date.now(), message, tone })
  }, [])

  const applySession = useCallback((session) => {
    setUser(session?.user || null)
    setWallet(session?.wallet || null)
    setStatus('ready')
  }, [])

  const clearSession = useCallback(() => {
    setUser(null)
    setWallet(null)
    setStatus('ready')
  }, [])

  const refresh = useCallback(async () => {
    const refreshId = ++refreshIdRef.current

    try {
      const session = await api.getSession(true)
      if (refreshId !== refreshIdRef.current) return false
      applySession(session)
      return Boolean(session?.user)
    } catch (error) {
      if (refreshId !== refreshIdRef.current) return false
      if (error?.status === 401) {
        clearSession()
        return false
      }
      setStatus('ready')
      return true
    }
  }, [applySession, clearSession])

  useEffect(() => {
    refresh()
  }, [refresh])

  useEffect(() => {
    if (!notice) return undefined
    const timer = setTimeout(() => setNotice(null), 4200)
    return () => clearTimeout(timer)
  }, [notice])

  const completeAuth = useCallback(
    async (request, successMessage) => {
      const result = await request()
      const refreshId = ++refreshIdRef.current
      const pendingUser = result?.user || null

      setUser(pendingUser)
      setWallet(result?.wallet || null)
      setStatus('loading')

      let verified = false

      try {
        const session = await api.getSession(true)
        if (refreshId !== refreshIdRef.current) return

        if (session?.user) {
          verified = true
          applySession(session)
        } else if (pendingUser) {
          await new Promise((resolve) => setTimeout(resolve, SESSION_RETRY_DELAY_MS))
          const retry = await api.getSession(true)
          if (refreshId !== refreshIdRef.current) return
          verified = Boolean(retry?.user)
          applySession(retry)
        } else {
          applySession(session)
        }
      } catch (error) {
        if (refreshId !== refreshIdRef.current) return
        if (error?.status === 401) clearSession()
        else setStatus('ready')
      }

      notify(
        verified ? successMessage : t('wallet.toasts.sessionUnverified'),
        verified ? 'success' : 'error',
      )

      return result
    },
    [applySession, clearSession, notify],
  )

  const login = useCallback(
    async (payload) => {
      const result = await api.login(payload)

      if (result?.two_factor_required) return result

      await completeAuth(() => Promise.resolve(result), t('wallet.toasts.login'))
      return result
    },
    [completeAuth],
  )

  const verifyLoginOtp = useCallback(
    (payload) => completeAuth(() => api.verifyLoginOtp(payload), t('wallet.toasts.login')),
    [completeAuth],
  )

  const register = useCallback(
    (payload) => completeAuth(() => api.register(payload), t('wallet.toasts.register')),
    [completeAuth],
  )

  const logout = useCallback(async () => {
    await api.logout()
    refreshIdRef.current += 1
    clearSession()
    notify(t('wallet.toasts.logout'))
  }, [clearSession, notify])

  const switchDemoRole = useCallback(
    async (role) => {
      refreshIdRef.current += 1
      const next = await api.setDemoRole(role)
      setUser(next)
      notify(t('wallet.toasts.demoRole', { role }))
    },
    [notify],
  )

  const updateWallet = useCallback((next) => setWallet(next), [])

  const value = useMemo(
    () => ({
      user,
      wallet,
      status,
      notice,
      notify,
      login,
      verifyLoginOtp,
      register,
      logout,
      refresh,
      updateWallet,
      switchDemoRole,
      isMember: Boolean(user) && user.role !== 'guest',
      isAdmin: user?.role === 'admin',
    }),
    [
      user,
      wallet,
      status,
      notice,
      notify,
      login,
      verifyLoginOtp,
      register,
      logout,
      refresh,
      updateWallet,
      switchDemoRole,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}
