import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'
import * as api from '../lib/api'

vi.mock('../lib/api', () => ({
  login: vi.fn(),
  verifyLoginOtp: vi.fn(),
  register: vi.fn(),
  getSession: vi.fn(),
  logout: vi.fn(),
  setDemoRole: vi.fn(),
}))

const member = { id: 2, name: 'Amina Njeri', role: 'member' }
const wallet = { id: 2, user_id: 2, balance_xaf: 28500, currency: 'XAF' }
const authedSession = { user: member, wallet }
const guestSession = { user: null, wallet: null }

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

describe('AuthProvider', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps auth status loading until the login session is verified', async () => {
    const verify = deferred()
    api.getSession.mockResolvedValueOnce(guestSession).mockImplementationOnce(() => verify.promise)
    api.login.mockResolvedValue({ user: member, wallet })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    let loginPromise

    await act(async () => {
      loginPromise = result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
      await Promise.resolve()
    })

    expect(result.current.status).toBe('loading')

    await act(async () => {
      verify.resolve(authedSession)
      await verify.promise
      await loginPromise
    })

    expect(result.current.status).toBe('ready')
    expect(result.current.user).toEqual(member)
  })

  it('ignores a stale mount session that resolves after login', async () => {
    const mount = deferred()
    api.getSession.mockImplementationOnce(() => mount.promise).mockResolvedValueOnce(authedSession)
    api.login.mockResolvedValue({ user: member })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    await act(async () => {
      mount.resolve(guestSession)
      await mount.promise
    })

    expect(result.current.user).toEqual(member)
    expect(result.current.wallet).toEqual(wallet)
  })

  it('retries a transient guest session before clearing the logged-in user', async () => {
    api.getSession
      .mockResolvedValueOnce(guestSession)
      .mockResolvedValueOnce(guestSession)
      .mockResolvedValueOnce(authedSession)
    api.login.mockResolvedValue({ user: member })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    await waitFor(() => expect(result.current.user).toEqual(member))
    expect(api.getSession).toHaveBeenCalledTimes(3)
    expect(api.getSession).toHaveBeenLastCalledWith(true)
  })

  it('keeps the authenticated user when a session refresh fails with a transport error', async () => {
    const admin = { id: 1, name: 'Campus Admin', role: 'admin' }
    api.getSession
      .mockResolvedValueOnce(authedSession)
      .mockResolvedValueOnce(authedSession)
      .mockRejectedValueOnce(new Error('network down'))
    api.login.mockResolvedValue({ user: member })
    api.setDemoRole.mockResolvedValue(admin)

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    await act(async () => {
      await result.current.switchDemoRole('admin')
    })

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.user).toEqual(admin)
    expect(result.current.status).toBe('ready')
    expect(api.getSession).toHaveBeenCalledTimes(3)
  })

  it('clears the authenticated user when a session refresh returns 401', async () => {
    const error = new Error('Unauthenticated')
    error.status = 401
    api.getSession.mockResolvedValueOnce(authedSession).mockRejectedValueOnce(error)
    api.login.mockResolvedValue({ user: member })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    expect(result.current.user).toBeNull()
    expect(result.current.wallet).toBeNull()
    expect(result.current.status).toBe('ready')
  })

  it('ignores a stale 401 rejection that resolves after login', async () => {
    const mount = deferred()
    const error = new Error('Unauthenticated')
    error.status = 401
    api.getSession.mockImplementationOnce(() => mount.promise).mockResolvedValueOnce(authedSession)
    api.login.mockResolvedValue({ user: member })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    await act(async () => {
      mount.reject(error)
      await mount.promise.catch(() => {})
    })

    expect(result.current.user).toEqual(member)
    expect(result.current.wallet).toEqual(wallet)
  })

  it('bypasses a cached guest session when refreshing after a wallet 401', async () => {
    api.getSession.mockResolvedValueOnce(authedSession).mockResolvedValueOnce(guestSession)
    api.login.mockResolvedValue({ user: member })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    let authenticated

    await act(async () => {
      authenticated = await result.current.refresh()
    })

    expect(authenticated).toBe(false)
    expect(api.getSession).toHaveBeenLastCalledWith(true)
  })

  it('clears the authenticated user when an explicit refresh returns 401', async () => {
    const error = new Error('Unauthenticated')
    error.status = 401
    api.getSession
      .mockResolvedValueOnce(authedSession)
      .mockResolvedValueOnce(authedSession)
      .mockRejectedValueOnce(error)
    api.login.mockResolvedValue({ user: member })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.login({ email: 'member@campusmarket.test', password: 'Member123!' })
    })

    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.user).toBeNull()
    expect(result.current.wallet).toBeNull()
    expect(result.current.status).toBe('ready')
  })

  it('returns an admin two-factor challenge without completing authentication', async () => {
    const challenge = {
      two_factor_required: true,
      email: 'admin@example.com',
      message: 'A verification code has been sent to your email address.',
    }
    api.getSession.mockResolvedValueOnce(guestSession)
    api.login.mockResolvedValue(challenge)

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })
    let output

    await act(async () => {
      output = await result.current.login({
        email: challenge.email,
        password: 'AdminPass123!',
      })
    })

    expect(output).toEqual(challenge)
    expect(api.getSession).toHaveBeenCalledTimes(1)
    expect(result.current.user).toBeNull()
    expect(result.current.status).toBe('ready')
  })

  it('completes authentication after the admin otp is verified', async () => {
    const admin = { id: 1, name: 'Campus Admin', role: 'admin' }
    api.getSession.mockResolvedValueOnce(guestSession).mockResolvedValueOnce({ user: admin, wallet: null })
    api.verifyLoginOtp.mockResolvedValue({ user: admin, message: 'Verification code confirmed.' })

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider })

    await act(async () => {
      await result.current.verifyLoginOtp({ email: admin.email, otp: '123456' })
    })

    expect(api.verifyLoginOtp).toHaveBeenCalledWith({ email: admin.email, otp: '123456' })
    expect(result.current.user).toEqual(admin)
    expect(result.current.status).toBe('ready')
  })
})
