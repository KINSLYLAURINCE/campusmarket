import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MyListings from './MyListings'
import { publicId } from '../lib/mockData'

const FIRST_PUBLIC_ID = publicId('listing', 1)
const SECOND_PUBLIC_ID = publicId('listing', 2)

const mocks = vi.hoisted(() => ({
  deleteListing: vi.fn(),
  listListings: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('react-router-dom', () => ({
  Link: ({ children, to }) => <a href={to}>{children}</a>,
  useNavigate: () => vi.fn(),
}))

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 7, role: 'member' },
    isAdmin: false,
    isMember: true,
    notify: mocks.notify,
  }),
}))

vi.mock('../lib/api', () => ({
  deleteListing: mocks.deleteListing,
  listListings: mocks.listListings,
}))

const listings = [
  {
    id: 1,
    public_id: FIRST_PUBLIC_ID,
    seller_id: 7,
    title: 'My old laptop',
    status: 'active',
    quantity: 1,
    quantity_sold: 0,
    price_xaf: 145000,
    category: 'Electronics',
    condition: 'good',
    created_at: '2026-01-10T00:00:00Z',
    images: [],
  },
  {
    id: 2,
    public_id: SECOND_PUBLIC_ID,
    seller_id: 7,
    title: 'Physics notes',
    status: 'sold',
    quantity: 1,
    quantity_sold: 1,
    price_xaf: 2000,
    category: 'Books',
    condition: 'like new',
    created_at: '2026-01-11T00:00:00Z',
    images: [],
  },
]

describe('MyListings', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.listListings.mockResolvedValue({ data: listings })
    mocks.deleteListing.mockResolvedValue({ ok: true })
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('loads only the signed-in user notices with their status and edit links', async () => {
    render(<MyListings />)

    expect(await screen.findByText('My old laptop')).toBeTruthy()
    expect(screen.getByText('Physics notes')).toBeTruthy()
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Sold').length).toBeGreaterThan(0)

    const editLinks = screen.getAllByRole('link', { name: /^edit$/i })
    expect(editLinks.map((link) => link.getAttribute('href'))).toEqual([
      `/sell/${FIRST_PUBLIC_ID}`,
      `/sell/${SECOND_PUBLIC_ID}`,
    ])
    expect(mocks.listListings).toHaveBeenCalledWith({ mine: 1 })
  })

  it('asks for confirmation before deleting a notice', async () => {
    render(<MyListings />)

    fireEvent.click(await screen.findByRole('button', { name: /remove my old laptop/i }))

    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(screen.getByText(/will disappear from the board/i)).toBeTruthy()
    expect(mocks.deleteListing).not.toHaveBeenCalled()
  })

  it('deletes a notice after confirmation and removes it from the board', async () => {
    render(<MyListings />)

    fireEvent.click(await screen.findByRole('button', { name: /remove my old laptop/i }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /remove notice/i }))

    await waitFor(() => {
      expect(mocks.deleteListing).toHaveBeenCalledWith(FIRST_PUBLIC_ID)
    })
    await waitFor(() => {
      expect(screen.queryByText('My old laptop')).toBeNull()
    })
    expect(screen.getByText('Physics notes')).toBeTruthy()
    expect(mocks.notify).toHaveBeenCalledWith('The notice has been removed.')
  })

  it('shows an empty state when the user has no notices', async () => {
    mocks.listListings.mockResolvedValueOnce({ data: [] })

    render(<MyListings />)

    expect(await screen.findByText(/you have not pinned a notice yet/i)).toBeTruthy()
  })

  it('shows an error state when loading fails', async () => {
    mocks.listListings.mockRejectedValueOnce(new Error('Network error'))

    render(<MyListings />)

    expect(await screen.findByText(/your notices could not load/i)).toBeTruthy()
    expect(screen.getByRole('button', { name: /try again/i })).toBeTruthy()
  })

  it('keeps the user on the page when deletion is cancelled', async () => {
    render(<MyListings />)

    fireEvent.click(await screen.findByRole('button', { name: /remove physics notes/i }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: /keep it/i }))

    expect(mocks.deleteListing).not.toHaveBeenCalled()
    expect(screen.getByText('Physics notes')).toBeTruthy()
  })
})
