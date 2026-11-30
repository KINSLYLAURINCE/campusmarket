import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Auth from './Auth'

const auth = vi.hoisted(() => ({
  login: vi.fn(),
  register: vi.fn(),
  verifyLoginOtp: vi.fn(),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => auth,
}))

describe('Auth password fields', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  afterEach(() => {
    cleanup()
  })

  it('toggles password visibility with an accessible button', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Auth />
      </MemoryRouter>,
    )

    const password = screen.getByLabelText('Password')

    expect(password.type).toBe('password')

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))

    expect(password.type).toBe('text')

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))

    expect(password.type).toBe('password')
  })

  it('links to password recovery from the sign in form', () => {
    render(
      <MemoryRouter initialEntries={['/login']}>
        <Auth />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('link', { name: 'Forgot password?' }).getAttribute('href'),
    ).toBe('/forgot-password')
  })

  it('toggles confirmation visibility on the registration form', () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Auth />
      </MemoryRouter>,
    )

    const confirmation = screen.getByLabelText('Confirm password')

    expect(confirmation.type).toBe('password')

    fireEvent.click(screen.getByRole('button', { name: 'Show confirmation' }))

    expect(confirmation.type).toBe('text')
  })

  it('shows the verification step after an admin login challenge', async () => {
    auth.login.mockResolvedValue({
      two_factor_required: true,
      email: 'admin@example.com',
      message: 'A verification code has been sent to your email address.',
      dev_otp: '123456',
    })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Auth />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'admin@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'AdminPass123!' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1))

    const otp = await screen.findByLabelText('Verification code')
    expect(otp).toBeTruthy()
    await waitFor(() => expect(document.activeElement).toBe(otp))
    expect(screen.getByText(/Demo code: 123456/)).toBeTruthy()
    expect(auth.verifyLoginOtp).not.toHaveBeenCalled()
  })

  it('verifies the six-digit admin code', async () => {
    auth.login.mockResolvedValue({
      two_factor_required: true,
      email: 'admin@example.com',
      message: 'A verification code has been sent to your email address.',
    })
    auth.verifyLoginOtp.mockResolvedValue({ user: { id: 1, role: 'admin' } })

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Auth />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'admin@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'AdminPass123!' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1))

    const otp = await screen.findByLabelText('Verification code')
    fireEvent.change(otp, { target: { value: '12a3456' } })
    fireEvent.click(screen.getByRole('button', { name: 'Verify code' }))

    expect(auth.verifyLoginOtp).toHaveBeenCalledWith({
      email: 'admin@example.com',
      otp: '123456',
    })
  })

  it('ignores duplicate verification submissions while a request is in flight', async () => {
    auth.login.mockResolvedValue({ two_factor_required: true, email: 'admin@example.com' })
    auth.verifyLoginOtp.mockReturnValue(new Promise(() => {}))

    render(
      <MemoryRouter initialEntries={['/login']}>
        <Auth />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'admin@example.com' },
    })
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'AdminPass123!' },
    })
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' }).at(-1))

    const otp = await screen.findByLabelText('Verification code')
    fireEvent.change(otp, { target: { value: '123456' } })

    const verify = screen.getByRole('button', { name: 'Verify code' })
    fireEvent.click(verify)
    fireEvent.click(verify)

    expect(auth.verifyLoginOtp).toHaveBeenCalledTimes(1)
  })
})
