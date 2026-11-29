import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicId } from './mockData'

const STORAGE_KEY = 'campusmarket:mock:v3'
const ADMIN_USER_PUBLIC_ID = publicId('user', 4)
const USER_PUBLIC_ID = publicId('user', 2)
const LISTING_PUBLIC_ID = publicId('listing', 7)
const REPORT_PUBLIC_ID = publicId('report', 5)
const ORDER_PUBLIC_ID = publicId('order', 9)
const TRANSACTION_ORDER_PUBLIC_ID = publicId('order', 12)

function mockState() {
  return {
    user: {
      id: 1,
      public_id: publicId('user', 1),
      name: 'Admin Tchimwa',
      role: 'admin',
      verified: true,
    },
    users: [
      {
        id: 1,
        public_id: publicId('user', 1),
        name: 'Admin Tchimwa',
        email: 'admin@campusmarket.test',
        role: 'admin',
        verified: true,
        phone: '+237699000001',
        created_at: '2026-01-01T00:00:00.000Z',
      },
      {
        id: 2,
        public_id: USER_PUBLIC_ID,
        name: 'Sherline Ngando',
        email: 'sherline@campusmarket.test',
        role: 'member',
        verified: false,
        phone: '+237699000002',
        created_at: '2026-01-02T00:00:00.000Z',
      },
    ],
    listings: [
      {
        id: 7,
        public_id: LISTING_PUBLIC_ID,
        seller_id: 2,
        seller_public_id: USER_PUBLIC_ID,
        title: 'Old calculator',
        status: 'active',
        quantity: 1,
        quantity_sold: 0,
        price_xaf: 5000,
        category: 'Electronics',
        condition: 'good',
        created_at: '2026-01-03T00:00:00.000Z',
        images: [{ image_path: 'listings/old-calculator.jpg' }],
      },
    ],
    reports: [
      {
        id: 5,
        public_id: REPORT_PUBLIC_ID,
        listing_id: 7,
        listing_public_id: LISTING_PUBLIC_ID,
        listing_title: 'Old calculator',
        reporter_id: 2,
        reporter_public_id: USER_PUBLIC_ID,
        reporter_name: 'Sherline Ngando',
        reason: 'suspicious',
        details: 'Please review the seller.',
        status: 'open',
        created_at: '2026-01-04T00:00:00.000Z',
      },
    ],
    comments: [],
    orders: [
      {
        id: 9,
        public_id: ORDER_PUBLIC_ID,
        listing_id: 7,
        listing_public_id: LISTING_PUBLIC_ID,
        listing_title: 'Old calculator',
        buyer_id: 2,
        buyer_public_id: USER_PUBLIC_ID,
        buyer_name: 'Sherline Ngando',
        seller_id: 2,
        seller_public_id: USER_PUBLIC_ID,
        seller_name: 'Sherline Ngando',
        status: 'paid',
        quantity: 1,
        amount_xaf: 5000,
        created_at: '2026-01-05T00:00:00.000Z',
      },
    ],
    transactions: [
      {
        id: 1,
        public_id: publicId('transaction', 1),
        order_id: 12,
        order_public_id: TRANSACTION_ORDER_PUBLIC_ID,
        wallet_id: 1,
        wallet_public_id: publicId('wallet', 1),
        user_id: 2,
        user_public_id: USER_PUBLIC_ID,
        type: 'payment',
        direction: 'debit',
        amount_xaf: 245000,
        reference: 'payment:pay-1',
        created_at: '2026-01-06T00:00:00.000Z',
      },
    ],
    audit_logs: [],
  }
}

async function loadMockApi(state = mockState()) {
  vi.stubEnv('VITE_USE_MOCKS', 'true')
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  vi.resetModules()

  return import('./api')
}

function readState() {
  return JSON.parse(localStorage.getItem(STORAGE_KEY))
}

afterEach(() => {
  vi.resetModules()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  localStorage.clear()
})

describe('admin api request paths', () => {
  it('uses /api/admin endpoints with query params and JSON bodies', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ data: { id: 1 }, ok: true }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const api = await import('./api')

    await api.updateAdminUserRole(ADMIN_USER_PUBLIC_ID, 'admin')
    await api.adminUsers({ role: 'admin', search: 'Aymar' })
    await api.updateAdminUserVerification(ADMIN_USER_PUBLIC_ID, true)
    await api.adminListings({ status: 'active', q: 'calculator' })
    await api.suspendAdminUser(ADMIN_USER_PUBLIC_ID, { reason: 'Abuse' })
    await api.adminTransactions({ order_public_id: TRANSACTION_ORDER_PUBLIC_ID, type: 'refund' })
    await api.adminAuditLogs({ event: 'user.suspended', actor_public_id: ADMIN_USER_PUBLIC_ID })
    await api.refundAdminOrder(ADMIN_USER_PUBLIC_ID, { idempotency_key: 'refund-1' })

    const calls = fetchMock.mock.calls.filter(([url]) => String(url).startsWith('/api/'))

    expect(calls.map(([url, options]) => [url, options.method])).toEqual([
      [`/api/admin/users/${ADMIN_USER_PUBLIC_ID}/role`, 'PATCH'],
      ['/api/admin/users?role=admin&search=Aymar', 'GET'],
      [`/api/admin/users/${ADMIN_USER_PUBLIC_ID}/verification`, 'PATCH'],
      ['/api/admin/listings?status=active&q=calculator', 'GET'],
      [`/api/admin/users/${ADMIN_USER_PUBLIC_ID}/suspend`, 'POST'],
      [
        `/api/admin/transactions?order_public_id=${TRANSACTION_ORDER_PUBLIC_ID}&type=refund`,
        'GET',
      ],
      [
        `/api/admin/audit-logs?event=user.suspended&actor_public_id=${ADMIN_USER_PUBLIC_ID}`,
        'GET',
      ],
      [`/api/admin/orders/${ADMIN_USER_PUBLIC_ID}/refund`, 'POST'],
    ])
    expect(calls[0][1].headers.get('Content-Type')).toBe('application/json')
    expect(calls[0][1].body).toBe(JSON.stringify({ role: 'admin' }))
    expect(calls[4][1].body).toBe(JSON.stringify({ reason: 'Abuse' }))
    expect(calls[7][1].body).toBe(JSON.stringify({ idempotency_key: 'refund-1' }))
    expect(fetchMock.mock.calls[0][0]).toBe('/sanctum/csrf-cookie')
  })
})

describe('mock admin mutations', () => {
  it('suspends a user without exposing the phone and writes an audit entry', async () => {
    const api = await loadMockApi()

    const result = await api.suspendAdminUser(USER_PUBLIC_ID, { reason: 'Repeated fake listing' })

    expect(result.data.suspended).toBe(true)
    expect(result.data.suspended_at).toBeTruthy()
    expect(result.data.phone).toBeUndefined()
    expect(result.data.phone_masked).toBe('237•••••••••')

    const state = readState()
    const user = state.users.find((item) => item.id === 2)

    expect(user.suspended).toBe(true)
    expect(user.phone).toBe('+237699000002')
    expect(state.audit_logs).toEqual([
      expect.objectContaining({
        action: 'user.suspended',
        target_public_id: USER_PUBLIC_ID,
        actor_public_id: publicId('user', 1),
        meta: { reason: 'Repeated fake listing' },
      }),
    ])
  })

  it('filters mock transactions by reference', async () => {
    const api = await loadMockApi()

    const result = await api.adminTransactions({ search: 'pay-1', type: 'payment' })

    expect(result.data).toHaveLength(1)
    expect(result.data[0].reference).toBe('payment:pay-1')
    expect(result.data[0].amount_xaf).toBe(245000)
    expect(result.data[0].user_public_id).toBe(USER_PUBLIC_ID)
  })

  it('refunds a paid order once and records both ledger movements', async () => {
    const api = await loadMockApi()

    const first = await api.refundAdminOrder(ORDER_PUBLIC_ID, { idempotency_key: 'refund-1' })
    const replay = await api.refundAdminOrder(ORDER_PUBLIC_ID, { idempotency_key: 'refund-1' })

    expect(first.data.status).toBe('refunded')
    expect(replay.replayed).toBe(true)
    expect(replay.data.status).toBe('refunded')

    const state = readState()
    const order = state.orders.find((item) => item.id === 9)

    expect(order.status).toBe('refunded')
    expect(state.transactions.map((item) => item.reference)).toEqual([
      'refund:refund-1',
      'refund-seller:refund-1',
      'payment:pay-1',
    ])
    expect(state.transactions[0]).toEqual(
      expect.objectContaining({
        order_public_id: ORDER_PUBLIC_ID,
        user_public_id: USER_PUBLIC_ID,
        type: 'refund',
        amount_xaf: 5000,
      }),
    )
    expect(state.audit_logs).toEqual([
      expect.objectContaining({
        action: 'order.refunded',
        target_public_id: ORDER_PUBLIC_ID,
        actor_public_id: publicId('user', 1),
      }),
    ])
  })

  it('resolves a report with a resolution note', async () => {
    const api = await loadMockApi()

    const result = await api.resolveAdminReport(REPORT_PUBLIC_ID, {
      resolution: 'resolved',
      resolution_note: 'Seller was contacted.',
    })

    expect(result.data.status).toBe('resolved')
    expect(result.data.resolution_note).toBe('Seller was contacted.')

    const state = readState()
    const report = state.reports.find((item) => item.id === 5)

    expect(report.status).toBe('resolved')
    expect(report.resolved_by).toBe(1)
    expect(report.resolved_at).toBeTruthy()
    expect(state.audit_logs).toEqual([
      expect.objectContaining({
        action: 'report.resolved',
        target_public_id: REPORT_PUBLIC_ID,
        meta: { resolution: 'resolved', note: 'Seller was contacted.' },
      }),
    ])
  })

  it('soft-deletes a listing while preserving its image', async () => {
    const api = await loadMockApi()

    const result = await api.deleteAdminListing(LISTING_PUBLIC_ID, {
      reason: 'Prohibited advertisement',
    })

    expect(result.ok).toBe(true)

    const state = readState()
    const listing = state.listings.find((item) => item.id === 7)

    expect(listing.trashed).toBe(true)
    expect(listing.status).toBe('hidden')
    expect(listing.images[0].image_path).toBe('listings/old-calculator.jpg')
    expect(state.audit_logs).toEqual([
      expect.objectContaining({
        action: 'listing.deleted',
        target_public_id: LISTING_PUBLIC_ID,
        meta: { reason: 'Prohibited advertisement' },
      }),
    ])
  })
})
