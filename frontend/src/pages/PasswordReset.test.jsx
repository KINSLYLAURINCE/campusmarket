import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PasswordReset from './PasswordReset'

const {
  notifyMock,
  refreshMock,
  requestPasswordResetMock,
  resetPasswordMock,
  verifyPasswordResetOtpMock,
} = vi.hoisted(() => ({
  notifyMock: vi.fn(),
  refreshMock: vi.fn(),
  requestPasswordResetMock: vi.fn(),
  resetPasswordMock: vi.fn(),
  verifyPasswordResetOtpMock: vi.fn(),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ notify: notifyMock, refresh: refreshMock }),
}))

vi.mock('../lib/api', () => ({
  isMockMode: false,
  requestPasswordReset: requestPasswordResetMock,
  verifyPasswordResetOtp: verifyPasswordResetOtpMock,
  resetPassword: resetPasswordMock,
}))

describe('PasswordReset', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    refreshMock.mockResolvedValue(true)
  })

  afterEach(() => {
    cleanup()
  })

  it('requests a code and shows the sent state', async () => {
    requestPasswordResetMock.mockResolvedValue({
      message: 'If the account exists, a verification code has been sent.',
    })

    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <PasswordReset />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'reset@example.com' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Send verification code/i }))

    expect(await screen.findByText('Code sent')).toBeTruthy()
    expect(requestPasswordResetMock).toHaveBeenCalledWith({ email: 'reset@example.com' })
  })

  it('verifies the code and resets the password', async () => {
    verifyPasswordResetOtpMock.mockResolvedValue({
      message: 'Verification code confirmed.',
    })
    resetPasswordMock.mockResolvedValue({
      message: 'Your password has been reset.',
    })

    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/reset-password', state: { email: 'reset@example.com' } },
        ]}
      >
        <Routes>
          <Route path="/reset-password" element={<PasswordReset />} />
          <Route path="/login" element={<div>Login page</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: '123456' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Verify code/i }))

    expect(await screen.findByText('Code verified')).toBeTruthy()

    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'NewStrongPass1!' },
    })
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'NewStrongPass1!' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Reset password/i }))

    expect(await screen.findByText('Login page')).toBeTruthy()
    expect(resetPasswordMock).toHaveBeenCalledWith({
      email: 'reset@example.com',
      otp: '123456',
      password: 'NewStrongPass1!',
      password_confirmation: 'NewStrongPass1!',
    })
    expect(notifyMock).toHaveBeenCalledWith('Your password has been reset.')
  })

  it('shows an alert when the code is rejected', async () => {
    verifyPasswordResetOtpMock.mockRejectedValue({
      message: 'The verification code is invalid or has expired.',
      errors: { otp: ['The verification code is invalid or has expired.'] },
    })

    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/reset-password', state: { email: 'reset@example.com' } },
        ]}
      >
        <PasswordReset />
      </MemoryRouter>,
    )

    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: '000000' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Verify code/i }))

    const alerts = await screen.findAllByRole('alert')

    expect(alerts.map((alert) => alert.textContent).join(' ')).toMatch(/invalid/i)
  })
})
