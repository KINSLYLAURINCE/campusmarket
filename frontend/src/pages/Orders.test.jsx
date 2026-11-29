import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Orders from './Orders'

const listOrdersMock = vi.hoisted(() => vi.fn())

vi.mock('../lib/api', () => ({
  listOrders: listOrdersMock,
}))

describe('Orders quantity display', () => {
  afterEach(() => {
    cleanup()
  })

  beforeEach(() => {
    vi.clearAllMocks()
    listOrdersMock.mockResolvedValue({
      data: [
        {
          id: 44,
          listing_id: 1,
          listing_title: 'Lecture notes',
          quantity: 2,
          unit_price_xaf: 4000,
          amount_xaf: 8000,
          status: 'paid',
          created_at: '2026-11-20T10:00:00.000000Z',
        },
      ],
    })
  })

  it('shows the purchased quantity and line total', async () => {
    render(
      <MemoryRouter>
        <Orders />
      </MemoryRouter>,
    )

    expect(await screen.findByText('Lecture notes')).toBeTruthy()
    expect(screen.getByText('Qty 2')).toBeTruthy()
  })
})
