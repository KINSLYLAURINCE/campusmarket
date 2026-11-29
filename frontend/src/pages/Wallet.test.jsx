import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import WalletPage from './Wallet'
import { useAuth } from '../context/AuthContext'

const { refresh, notify } = vi.hoisted(() => ({
  refresh: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ wallet: null, refresh, notify }),
}))

const { createIdempotencyKeyMock, getWalletMock, topUpWalletMock } = vi.hoisted(() => ({
  createIdempotencyKeyMock: vi.fn(),
  getWalletMock: vi.fn(),
  topUpWalletMock: vi.fn(),
}))

vi.mock('../lib/api', () => ({
  createIdempotencyKey: createIdempotencyKeyMock,
  getWallet: getWalletMock,
  topUpWallet: topUpWalletMock,
}))

const readyWallet = {
  data: {
    id: 2,
    user_id: 2,
    balance_xaf: 10000,
    currency: 'XAF',
    transactions: [],
  },
}

describe('WalletPage', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    useAuth.mockClear?.()
    refresh.mockResolvedValue(true)
    notify.mockImplementation(() => {})
    createIdempotencyKeyMock.mockReturnValue('key-1')
  })

  it('rejects non-integer amounts without calling the top-up API', async () => {
    getWalletMock.mockResolvedValue(readyWallet)
    render(<WalletPage />)
    await screen.findByText('Movement ledger')

    fireEvent.click(screen.getByRole('button', { name: /Top up/ }))
    fireEvent.change(screen.getByLabelText(/Custom amount/i), { target: { value: '499.5' } })
    fireEvent.click(screen.getByRole('button', { name: /^Add / }))

    expect(topUpWalletMock).not.toHaveBeenCalled()
    expect(screen.getByText(/whole amount between/)).toBeTruthy()
  })

  it('refreshes and retries once when the wallet load returns 401', async () => {
    const error = new Error('Unauthenticated')
    error.status = 401
    getWalletMock.mockRejectedValueOnce(error).mockResolvedValueOnce(readyWallet)

    render(<WalletPage />)

    await waitFor(() => expect(getWalletMock).toHaveBeenCalledTimes(2))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(await screen.findByText('Movement ledger')).toBeTruthy()
  })

  it('does not retry the wallet after refresh cannot restore the session', async () => {
    const error = new Error('Unauthenticated')
    error.status = 401
    getWalletMock.mockRejectedValueOnce(error)
    refresh.mockResolvedValueOnce(false)

    render(<WalletPage />)

    await waitFor(() => expect(getWalletMock).toHaveBeenCalledTimes(1))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/session expired/i)).toBeTruthy()
  })

  it('keeps focus in the custom amount input after each keystroke', async () => {
    getWalletMock.mockResolvedValue(readyWallet)
    render(<WalletPage />)
    await screen.findByText('Movement ledger')

    fireEvent.click(screen.getByRole('button', { name: /Top up/ }))
    const input = screen.getByLabelText(/Custom amount/i)
    input.focus()

    fireEvent.change(input, { target: { value: '12000' } })
    expect(document.activeElement).toBe(input)
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(input.value).toBe('12000')

    fireEvent.change(input, { target: { value: '120000' } })
    expect(document.activeElement).toBe(input)
    expect(input.value).toBe('120000')
  })
})
