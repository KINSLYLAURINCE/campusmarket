import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import AdminLayout from '../../components/admin/AdminLayout'
import AdminAuditLogs from './AdminAuditLogs'
import AdminComments from './AdminComments'
import AdminListings from './AdminListings'
import AdminOrders from './AdminOrders'
import AdminOverview from './AdminOverview'
import AdminReports from './AdminReports'
import AdminUsers from './AdminUsers'
import AdminWallets from './AdminWallets'

const mocks = vi.hoisted(() => ({
  notify: vi.fn(),
  adminAuditLogs: vi.fn(),
  adminComments: vi.fn(),
  adminDashboard: vi.fn(),
  adminListings: vi.fn(),
  adminOrders: vi.fn(),
  adminReports: vi.fn(),
  adminTransactions: vi.fn(),
  adminUsers: vi.fn(),
  adminWallets: vi.fn(),
  cancelAdminOrder: vi.fn(),
  deleteAdminComment: vi.fn(),
  deleteAdminListing: vi.fn(),
  isMockMode: false,
  refundAdminOrder: vi.fn(),
  reopenAdminReport: vi.fn(),
  resolveAdminReport: vi.fn(),
  restoreAdminListing: vi.fn(),
  suspendAdminUser: vi.fn(),
  updateAdminListingStatus: vi.fn(),
}))

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ notify: mocks.notify }),
}))

vi.mock('../../lib/api', () => ({ ...mocks }))

function meta(overrides = {}) {
  return {
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 1,
    ...overrides,
  }
}

function renderPage(page) {
  return render(<MemoryRouter>{page}</MemoryRouter>)
}

describe('admin pages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.adminDashboard.mockResolvedValue({
      users: 12,
      listings: 30,
      orders: 8,
      reports: 3,
      pending_reports: 2,
      open_reports: 2,
      total_balance_xaf: 245000,
      recent_audit_logs: {
        data: [
          {
            id: 4,
            action: 'user.role_updated',
            actor_name: 'Campus Admin',
            target_type: 'user',
            target_id: 2,
            created_at: '2026-11-26T09:00:00Z',
          },
        ],
      },
    })
    mocks.adminUsers.mockResolvedValue({
      data: [
        {
          id: 2,
          name: 'Jane Doe',
          email: 'jane@campus.test',
          role: 'member',
          is_verified: true,
          phone_masked: '237•••••••••',
          suspended: false,
          created_at: '2026-11-20T10:00:00Z',
        },
      ],
      meta: meta(),
    })
    mocks.adminListings.mockResolvedValue({
      data: [
        {
          id: 7,
          title: 'Campus bicycle',
          seller_name: 'Jane Doe',
          status: 'active',
          quantity: 1,
          quantity_sold: 0,
          price_xaf: 85000,
          reports_count: 2,
          image_url: null,
          created_at: '2026-11-21T10:00:00Z',
        },
      ],
      meta: meta(),
    })
    mocks.adminReports.mockResolvedValue({
      data: [
        {
          id: 5,
          listing_id: 7,
          listing_title: 'Campus bicycle',
          reporter_name: 'Bruce Kamdem',
          reason: 'Looks like spam',
          status: 'open',
          created_at: '2026-11-22T10:00:00Z',
        },
      ],
      meta: meta(),
    })
    mocks.adminComments.mockResolvedValue({
      data: [
        {
          id: 8,
          listing_id: 7,
          listing_title: 'Campus bicycle',
          author_name: 'Bruce Kamdem',
          body: 'Is this still available?',
          created_at: '2026-11-23T10:00:00Z',
        },
      ],
      meta: meta(),
    })
    mocks.adminOrders.mockResolvedValue({
      data: [
        {
          id: 12,
          listing_title: 'Campus bicycle',
          buyer_name: 'Jane Doe',
          seller_name: 'Bruce Kamdem',
          amount_xaf: 85000,
          quantity: 1,
          status: 'paid',
          created_at: '2026-11-24T10:00:00Z',
        },
      ],
      meta: meta(),
    })
    mocks.adminWallets.mockResolvedValue({
      data: [
        {
          id: 2,
          user_id: 2,
          user_name: 'Jane Doe',
          user_email: 'jane@campus.test',
          balance_xaf: 245000,
        },
      ],
      meta: meta(),
    })
    mocks.adminTransactions.mockResolvedValue({
      data: [
        {
          id: 3,
          user_name: 'Jane Doe',
          order_id: 12,
          type: 'payment',
          amount_xaf: -85000,
          balance_after_xaf: 245000,
          reference: 'payment:pay-1',
          created_at: '2026-11-24T10:00:00Z',
        },
      ],
      meta: meta(),
    })
    mocks.adminAuditLogs.mockResolvedValue({
      data: [
        {
          id: 4,
          action: 'user.role_updated',
          actor_name: 'Campus Admin',
          target_type: 'user',
          target_id: 2,
          meta: { from: 'member', to: 'admin' },
          created_at: '2026-11-26T09:00:00Z',
        },
      ],
      meta: meta(),
    })

    mocks.suspendAdminUser.mockResolvedValue({ data: { id: 2, suspended: true } })
    mocks.updateAdminListingStatus.mockResolvedValue({ data: { id: 7, status: 'hidden' } })
    mocks.deleteAdminListing.mockResolvedValue({ ok: true })
    mocks.restoreAdminListing.mockResolvedValue({ data: { id: 7, status: 'active' } })
    mocks.resolveAdminReport.mockResolvedValue({ data: { id: 5, status: 'resolved' } })
    mocks.reopenAdminReport.mockResolvedValue({ data: { id: 5, status: 'open' } })
    mocks.deleteAdminComment.mockResolvedValue({ ok: true })
    mocks.refundAdminOrder.mockResolvedValue({ data: { id: 12, status: 'refunded' }, replayed: false })
    mocks.cancelAdminOrder.mockResolvedValue({ data: { id: 12, status: 'cancelled' } })
  })

  afterEach(() => cleanup())

  it('shows dashboard metrics and recent audit activity', async () => {
    renderPage(<AdminOverview />)

    expect(await screen.findByText('user.role_updated')).toBeTruthy()
    expect(screen.getByText('Users')).toBeTruthy()
    expect(screen.getByText('12')).toBeTruthy()
    expect(screen.getByText(/Pending reports/)).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy()
  })

  it('filters users, masks phone numbers, and suspends with confirmation', async () => {
    renderPage(<AdminUsers />)

    expect(await screen.findByText('Jane Doe')).toBeTruthy()
    expect(screen.getByText('237•••••••••')).toBeTruthy()
    expect(screen.queryByText('+237699999999')).toBeNull()

    fireEvent.change(screen.getByLabelText('Search users'), { target: { value: 'jane' } })
    await waitFor(() =>
      expect(mocks.adminUsers).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'jane' }),
      ),
    )

    fireEvent.click(screen.getByRole('button', { name: /suspend jane doe/i }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(mocks.suspendAdminUser).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /^suspend user$/i }).disabled).toBe(true)

    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'Fraud investigation' },
    })
    expect(screen.getByRole('button', { name: /^suspend user$/i }).disabled).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: /^suspend user$/i }))

    await waitFor(() =>
      expect(mocks.suspendAdminUser).toHaveBeenCalledWith(2, {
        reason: 'Fraud investigation',
      }),
    )
    expect(mocks.notify).toHaveBeenCalledWith(expect.stringMatching(/suspended/i))
  })

  it('keeps focus inside confirmation dialogs and restores it on close', async () => {
    renderPage(<AdminUsers />)

    const trigger = await screen.findByRole('button', { name: /suspend jane doe/i })
    trigger.focus()
    fireEvent.click(trigger)

    const dialog = screen.getByRole('dialog')
    expect(document.activeElement).toBe(dialog)

    fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Fraud investigation' } })
    const reasonInput = screen.getByLabelText('Reason')
    const confirm = screen.getByRole('button', { name: /^suspend user$/i })

    confirm.focus()
    fireEvent.keyDown(confirm, { key: 'Tab' })
    expect(document.activeElement).toBe(reasonInput)

    fireEvent.keyDown(reasonInput, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(confirm)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('moderates reported listings from the listing queue', async () => {
    renderPage(<AdminListings />)

    expect(await screen.findByText('Campus bicycle')).toBeTruthy()
    expect(screen.getByText('2 reports')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /hide campus bicycle/i }))

    await waitFor(() =>
      expect(mocks.updateAdminListingStatus).toHaveBeenCalledWith(7, {
        status: 'hidden',
      }),
    )
    expect(mocks.notify).toHaveBeenCalledWith(expect.stringMatching(/hidden/i))
  })

  it('resolves a report with a note', async () => {
    renderPage(<AdminReports />)

    expect(await screen.findByText('Looks like spam')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /resolve report 5/i }))
    fireEvent.change(screen.getByLabelText('Note'), {
      target: { value: 'Seller warned' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^resolve report$/i }))

    await waitFor(() =>
      expect(mocks.resolveAdminReport).toHaveBeenCalledWith(5, {
        resolution: 'resolved',
        resolution_note: 'Seller warned',
      }),
    )
  })

  it('deletes an abusive comment after confirmation', async () => {
    renderPage(<AdminComments />)

    expect(await screen.findByText('Is this still available?')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /delete comment 8/i }))
    fireEvent.click(screen.getByRole('button', { name: /^delete comment$/i }))

    await waitFor(() => expect(mocks.deleteAdminComment).toHaveBeenCalledWith(8, {}))
  })

  it('refunds a paid order with an idempotency key', async () => {
    renderPage(<AdminOrders />)

    expect(await screen.findByText('Campus bicycle')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /refund order 12/i }))
    fireEvent.change(screen.getByLabelText('Idempotency key'), {
      target: { value: 'refund-key-1' },
    })
    fireEvent.change(screen.getByLabelText('Reason'), {
      target: { value: 'Buyer complaint' },
    })
    fireEvent.click(screen.getByRole('button', { name: /^confirm refund$/i }))

    await waitFor(() =>
      expect(mocks.refundAdminOrder).toHaveBeenCalledWith(12, {
        idempotency_key: 'refund-key-1',
        reason: 'Buyer complaint',
      }),
    )
  })

  it('shows wallet balances and transactions without balance editing controls', async () => {
    renderPage(<AdminWallets />)

    expect(await screen.findByText('245000 XAF')).toBeTruthy()
    expect(screen.getByText('payment:pay-1')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /edit balance/i })).toBeNull()
  })

  it('keeps wallet and transaction filters independent', async () => {
    render(
      <MemoryRouter initialEntries={['/?wallet_search=jane&transaction_search=pay-1']}>
        <AdminWallets />
      </MemoryRouter>,
    )

    expect(await screen.findByText('payment:pay-1')).toBeTruthy()
    expect(mocks.adminWallets).toHaveBeenCalledWith(expect.objectContaining({ search: 'jane' }))
    expect(mocks.adminTransactions).toHaveBeenCalledWith(expect.objectContaining({ search: 'pay-1' }))
    expect(screen.getByLabelText('Search wallets').value).toBe('jane')
    expect(screen.getByLabelText('Search transactions').value).toBe('pay-1')
  })

  it('shows audit entries without mutation controls', async () => {
    renderPage(<AdminAuditLogs />)

    expect(await screen.findByText('user.role_updated')).toBeTruthy()
    expect(screen.getByText('Campus Admin')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /delete/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /edit/i })).toBeNull()
  })

  it('restores audit log filters from the URL', async () => {
    render(
      <MemoryRouter
        initialEntries={[
          '/?search=user.role_updated&action=user.role_updated&from=2026-11-01&to=2026-11-30',
        ]}
      >
        <AdminAuditLogs />
      </MemoryRouter>,
    )

    expect(await screen.findByText('user.role_updated')).toBeTruthy()
    expect(screen.getByLabelText('Search log').value).toBe('user.role_updated')
    expect(screen.getByLabelText('Action').value).toBe('user.role_updated')
    expect(screen.getByLabelText('From').value).toBe('2026-11-01')
    expect(screen.getByLabelText('To').value).toBe('2026-11-30')
  })

  it('uses dedicated admin navigation without marketplace tabs', async () => {
    render(
      <MemoryRouter initialEntries={['/admin/orders']}>
        <Routes>
          <Route path="/admin" element={<AdminLayout />}>
            <Route path="orders" element={<p>Orders page</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    )

    expect(await screen.findByText('Orders page')).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Board' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Sell' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'My listings' })).toBeNull()
    expect(screen.getAllByRole('link', { name: 'Users' }).length).toBeGreaterThan(0)
    expect(screen.getAllByRole('link', { name: 'Audit log' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('navigation', { name: 'Administration sections' }).className).toContain(
      'overflow-y-auto',
    )
  })
})
