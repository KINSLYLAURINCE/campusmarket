import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ListingDetail from './ListingDetail'

const LISTING_PUBLIC_ID = '00000000-0000-4000-8000-000000010001'
const SELLER_PUBLIC_ID = '00000000-0000-4000-8000-000000010002'
const BUYER_PUBLIC_ID = '00000000-0000-4000-8000-000000010099'
const ORDER_PUBLIC_ID = '00000000-0000-4000-8000-000000010044'

const mocks = vi.hoisted(() => ({
  addComment: vi.fn(),
  deleteListing: vi.fn(),
  getListing: vi.fn(),
  listComments: vi.fn(),
  moderateListing: vi.fn(),
  payOrder: vi.fn(),
  createOrder: vi.fn(),
  createIdempotencyKey: vi.fn(),
  reportListing: vi.fn(),
  navigate: vi.fn(),
  refresh: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('react-router-dom', () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useNavigate: () => mocks.navigate,
  useParams: () => ({ id: LISTING_PUBLIC_ID }),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 99, public_id: BUYER_PUBLIC_ID, role: 'member' },
    isAdmin: false,
    isMember: true,
    refresh: mocks.refresh,
    notify: mocks.notify,
  }),
}))

vi.mock('../lib/api', () => ({
  addComment: mocks.addComment,
  deleteListing: mocks.deleteListing,
  getListing: mocks.getListing,
  listComments: mocks.listComments,
  moderateListing: mocks.moderateListing,
  payOrder: mocks.payOrder,
  createOrder: mocks.createOrder,
  createIdempotencyKey: mocks.createIdempotencyKey,
  reportListing: mocks.reportListing,
}))

describe('ListingDetail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createIdempotencyKey.mockReturnValue('test-key')
    mocks.listComments.mockResolvedValue({ data: [] })
    mocks.getListing.mockResolvedValue({
      data: {
        id: 1,
        public_id: LISTING_PUBLIC_ID,
        title: 'Generator',
        description: 'Portable generator in good condition.',
        price_xaf: 125000,
        quantity: 2,
        quantity_sold: 0,
        status: 'available',
        category: 'Electronics',
        condition: 'good',
        seller_id: 2,
        seller_public_id: SELLER_PUBLIC_ID,
        seller_name: 'Sherline Ngando',
        created_at: '2026-01-15T10:00:00Z',
        verified: false,
        images: [],
      },
    })
    mocks.createOrder.mockResolvedValue({
      data: { id: 44, public_id: ORDER_PUBLIC_ID },
    })
    mocks.payOrder.mockResolvedValue({ data: { status: 'paid' } })
  })

  it('shows an error state when the listing cannot be loaded', async () => {
    mocks.getListing.mockRejectedValueOnce(new Error('Not found'))

    render(<ListingDetail />)

    expect(await screen.findByText(/notice not found/i)).toBeTruthy()
  })

  it('passes the chosen quantity to the order', async () => {
    render(<ListingDetail />)

    const quantity = await screen.findByLabelText(/quantity/i)
    fireEvent.change(quantity, { target: { value: '2' } })

    fireEvent.click(screen.getByRole('button', { name: /pay from wallet/i }))

    const dialog = await screen.findByRole('dialog')
    fireEvent.click(
      within(dialog).getByRole('button', { name: /^pay/i }),
    )

    await waitFor(() => {
      expect(mocks.createOrder).toHaveBeenCalledWith(LISTING_PUBLIC_ID, expect.any(String), 2)
    })
    expect(mocks.payOrder).toHaveBeenCalledWith(ORDER_PUBLIC_ID, expect.any(String))
  })
})
