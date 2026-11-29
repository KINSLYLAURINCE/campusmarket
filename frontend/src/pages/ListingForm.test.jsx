import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import ListingForm from './ListingForm'

const mocks = vi.hoisted(() => ({
  createListing: vi.fn(),
  notify: vi.fn(),
  params: { id: undefined },
  updateListing: vi.fn(),
}))

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    useNavigate: () => vi.fn(),
    useParams: () => mocks.params,
  }
})

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ notify: mocks.notify }),
}))

vi.mock('../lib/api', () => ({
  createListing: mocks.createListing,
  getListing: vi.fn(),
  updateListing: mocks.updateListing,
}))

function renderForm() {
  return render(
    <MemoryRouter>
      <ListingForm />
    </MemoryRouter>,
  )
}

describe('ListingForm stock field', () => {
  afterEach(() => {
    cleanup()
    mocks.params.id = undefined
  })

  beforeEach(() => {
    vi.clearAllMocks()
    mocks.createListing.mockResolvedValue({ data: { id: 12 } })
    mocks.updateListing.mockResolvedValue({ data: { id: 12 } })
  })

  it('sends the available quantity when pinning a notice', async () => {
    const { container } = renderForm()

    fireEvent.change(screen.getByLabelText(/available quantity/i), { target: { value: '4' } })
    fireEvent.submit(container.querySelector('form'))

    await waitFor(() => expect(mocks.createListing).toHaveBeenCalledTimes(1))
    expect(mocks.createListing.mock.calls[0][0].get('quantity')).toBe('4')
  })

  it('derives status from stock instead of exposing a manual status control', async () => {
    mocks.params.id = '9'
    const { getListing } = await import('../lib/api')
    getListing.mockResolvedValue({
      data: {
        id: 9,
        title: 'Sold notebooks',
        description: 'Already gone.',
        price_xaf: 2000,
        category: 'Books',
        condition: 'Good',
        quantity: 0,
        status: 'sold',
        image_url: null,
      },
    })

    renderForm()

    const quantity = await screen.findByLabelText(/available quantity/i)
    expect(quantity.value).toBe('0')
    expect(screen.queryByLabelText('Status')).toBeNull()
  })
})
