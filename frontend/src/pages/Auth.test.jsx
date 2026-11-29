import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Auth from './Auth'

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ login: vi.fn(), register: vi.fn() }),
}))

describe('Auth password fields', () => {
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
})
