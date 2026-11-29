import { afterEach, describe, expect, it, vi } from 'vitest'
import { publicId } from './mockData'

const STORAGE_KEY = 'campusmarket:mock:v3'

function mockState() {
  return {
    user: {
      id: 1,
      public_id: publicId('user', 1),
      name: 'Aymar Tchimwa',
      email: 'aymar@iub-isstn.cm',
      role: 'member',
      phone_masked: '+237 6** *** **7',
      verified: true,
    },
    wallet: {
      public_id: publicId('wallet', 1),
      user_public_id: publicId('user', 1),
      balance_xaf: 10000,
      currency: 'XAF',
      transactions: [],
    },
    listings: [
      {
        id: 1,
        public_id: publicId('listing', 1),
        seller_id: 2,
        seller_public_id: publicId('user', 2),
        title: 'Lecture notes',
        price_xaf: 1000,
        quantity: 2,
        quantity_sold: 0,
        seller_name: 'Sherline Ngando',
        status: 'active',
      },
    ],
    orders: [],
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

describe('mock localization', () => {
  it('searches translated values from keys and preserves generated key metadata', async () => {
    localStorage.setItem('campusmarket:locale', 'fr')
    const api = await loadMockApi({
      ...mockState(),
      listings: [
        {
          ...mockState().listings[0],
          title: 'Lecture notes',
          title_key: 'mock.listing.title.notes',
        },
      ],
    })

    const result = await api.listListings({ search: 'Notes de calcul' })
    expect(result.data).toHaveLength(1)

    const user = await api.setDemoRole('admin')
    expect(user.name_key).toBe('mock.name.admin')

    const comment = await api.addComment(publicId('listing', 1), 'Bonjour')
    expect(comment.data.author_name_key).toBe('mock.name.admin')
    expect(comment.data.listing_title_key).toBe('mock.listing.title.notes')

    const form = new FormData()
    form.append('title', 'Custom title')
    form.append('description', 'Custom description')
    form.append('price_xaf', '1000')
    form.append('category', 'books')
    form.append('condition', 'good')
    form.append('quantity', '2')
    form.append('title_key', '')
    form.append('description_key', '')
    form.append('description_params', '{}')

    const updated = await api.updateListing(publicId('listing', 1), form)
    expect(updated.data.title_key).toBe('')
    expect(updated.data.description_key).toBe('')
    expect(updated.data.title).toBe('Custom title')
  })
})

describe('getSession', () => {
  it('cache-busts verification requests and includes cookies', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ user: null, wallet: null }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const { getSession } = await import('./api')
    await getSession(true)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toMatch(/^\/api\/session\?_=\d+$/)
    expect(options.method).toBe('GET')
    expect(options.credentials).toBe('include')
  })
})

describe('mock order flow', () => {
  it('prices quantity and updates stock, sold count, and wallet on payment', async () => {
    const api = await loadMockApi()
    const listingPublicId = publicId('listing', 1)

    const response = await api.createOrder(listingPublicId, 'order-1', 2)

    expect(response.data.quantity).toBe(2)
    expect(response.data.amount_xaf).toBe(2000)

    const payment = await api.payOrder(response.data.public_id, 'pay-1')

    expect(payment.data.status).toBe('paid')

    const state = readState()

    expect(state.listings[0].quantity).toBe(0)
    expect(state.listings[0].quantity_sold).toBe(2)
    expect(state.listings[0].status).toBe('sold')
    expect(state.wallet.balance_xaf).toBe(8000)
    expect(state.wallet.transactions[0].reference).toBe('payment:pay-1')
  })

  it('replays the same order idempotently and rejects a different request', async () => {
    const api = await loadMockApi()
    const listingPublicId = publicId('listing', 1)

    const first = await api.createOrder(listingPublicId, 'order-1', 2)
    const replay = await api.createOrder(listingPublicId, 'order-1', 2)

    expect(replay.replayed).toBe(true)
    expect(replay.data.public_id).toBe(first.data.public_id)
    expect((await api.listOrders()).data.length).toBe(1)

    await expect(api.createOrder(listingPublicId, 'order-1', 1)).rejects.toThrow(/idempotency/i)
  })

  it('rejects payment when stock was exhausted after ordering', async () => {
    const api = await loadMockApi()

    const response = await api.createOrder(publicId('listing', 1), 'order-1', 2)
    const state = readState()
    state.listings[0].quantity = 0
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))

    await expect(api.payOrder(response.data.public_id, 'pay-1')).rejects.toThrow(/stock/i)
  })

  it('rejects a payment replay with a different idempotency key', async () => {
    const api = await loadMockApi()

    const response = await api.createOrder(publicId('listing', 1), 'order-1', 1)
    const payment = await api.payOrder(response.data.public_id, 'pay-1')
    const replay = await api.payOrder(response.data.public_id, 'pay-1')

    expect(replay.replayed).toBe(true)
    expect(replay.data.public_id).toBe(payment.data.public_id)

    await expect(api.payOrder(response.data.public_id, 'pay-2')).rejects.toThrow(/idempotency/i)
  })
})

describe('mock wallet flow', () => {
  it('replays the same top-up idempotently without double crediting', async () => {
    const api = await loadMockApi()

    const first = await api.topUpWallet(5000, 'topup-1')
    const replay = await api.topUpWallet(5000, 'topup-1')

    expect(first.replayed).toBe(false)
    expect(replay.replayed).toBe(true)
    expect(replay.data.balance_xaf).toBe(15000)
    expect(
      readState().wallet.transactions.filter(
        (transaction) => transaction.reference === 'topup:topup-1',
      ),
    ).toHaveLength(1)
  })

  it('rejects a top-up replay with a different amount', async () => {
    const api = await loadMockApi()

    await api.topUpWallet(5000, 'topup-1')

    await expect(api.topUpWallet(9000, 'topup-1')).rejects.toThrow(/idempotency/i)
    expect(readState().wallet.balance_xaf).toBe(15000)
  })
})

describe('password reset api', () => {
  it('posts forgot, verify and reset payloads to the backend', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ message: 'ok' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const api = await import('./api')

    await api.requestPasswordReset({ email: 'reset@example.com' })
    await api.verifyPasswordResetOtp({ email: 'reset@example.com', otp: '123456' })
    await api.resetPassword({
      email: 'reset@example.com',
      otp: '123456',
      password: 'NewStrongPass1!',
      password_confirmation: 'NewStrongPass1!',
    })

    const urls = fetchMock.mock.calls.map(([url]) => url)

    expect(urls).toContain('/api/forgot-password')
    expect(urls).toContain('/api/verify-reset-otp')
    expect(urls).toContain('/api/reset-password')
  })

  it('supports the full mock otp flow without storing the code', async () => {
    const api = await loadMockApi()
    const email = 'aymar@iub-isstn.cm'
    const sent = await api.requestPasswordReset({ email })

    expect(sent.dev_otp).toMatch(/^\d{6}$/)
    expect(readState().password_reset).toHaveProperty('otp_hash')
    expect(readState().password_reset).not.toHaveProperty('otp')

    await expect(
      api.verifyPasswordResetOtp({ email, otp: '000000' }),
    ).rejects.toThrow(/invalid/i)

    await api.verifyPasswordResetOtp({ email, otp: sent.dev_otp })
    await api.resetPassword({
      email,
      otp: sent.dev_otp,
      password: 'NewStrongPass1!',
      password_confirmation: 'NewStrongPass1!',
    })

    expect(readState().password_reset).toBeUndefined()
  })
})

describe('admin login otp api', () => {
  it('posts the admin login otp verification payload to the backend', async () => {
    vi.stubEnv('VITE_USE_MOCKS', 'false')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ message: 'ok' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const api = await import('./api')

    await api.verifyLoginOtp({ email: 'admin@example.com', otp: '123456' })

    const urls = fetchMock.mock.calls.map(([url]) => url)

    expect(urls).toContain('/api/verify-login-otp')
  })

  it('returns a challenge instead of a session for mock admin logins', async () => {
    const api = await loadMockApi()

    const result = await api.login({ email: 'admin@campus.test', password: 'AdminPass123!' })

    expect(result.two_factor_required).toBe(true)
    expect(result.email).toBe('admin@campus.test')
    expect(result).not.toHaveProperty('user')
    expect(readState().login_otp).toHaveProperty('otp_hash')
  })

  it('does not treat every admin-prefixed email as the mock admin', async () => {
    const api = await loadMockApi()

    const result = await api.login({ email: 'other-admin@example.com', password: 'AdminPass123!' })

    expect(result.two_factor_required).toBeUndefined()
    expect(result.user.role).toBe('member')
    expect(readState().login_otp).toBeUndefined()
  })

  it('uses the configured mock admin email from the environment', async () => {
    vi.stubEnv('VITE_DEMO_ADMIN_EMAIL', 'custom-admin@example.com')
    const api = await loadMockApi()

    const result = await api.login({ email: 'custom-admin@example.com', password: 'AdminPass123!' })

    expect(result.two_factor_required).toBe(true)
    expect(result.email).toBe('custom-admin@example.com')
  })

  it('completes the mock admin login after otp verification', async () => {
    const api = await loadMockApi()
    const email = 'admin@campus.test'
    const challenge = await api.login({ email, password: 'AdminPass123!' })

    const result = await api.verifyLoginOtp({ email, otp: challenge.dev_otp })

    expect(result.user.role).toBe('admin')
    expect(readState().user.role).toBe('admin')
    expect(readState().login_otp).toBeUndefined()
  })
})
