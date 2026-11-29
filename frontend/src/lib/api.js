import {
  makePublicId,
  mockCategories as getMockCategories,
  nextNumericId,
  publicId,
  readMock,
  writeMock,
} from './mockData'
import { displayValue, t } from '../i18n/LocaleContext'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''
const USE_MOCKS =
  import.meta.env.VITE_USE_MOCKS === undefined
    ? import.meta.env.DEV
    : import.meta.env.VITE_USE_MOCKS === 'true'

export const isMockMode = USE_MOCKS

const MOCK_OTP_DISCLOSURE = USE_MOCKS && (import.meta.env.DEV || import.meta.env.MODE === 'test')

const MOCK_ADMIN_EMAIL = String(import.meta.env.VITE_DEMO_ADMIN_EMAIL || 'admin@campus.test').toLowerCase()

function localizedSearchText(item, fields) {
  return fields
    .map(([field, keyField, paramsField]) =>
      keyField && item?.[keyField]
        ? String(displayValue(item, field, keyField, paramsField) ?? '')
        : String(item?.[field] ?? ''),
    )
    .join(' ')
    .toLowerCase()
}

export function createIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID()
  }

  if (!globalThis.crypto?.getRandomValues) {
    return `${Date.now().toString(16)}-${Math.random().toString(36).slice(2)}`
  }

  const bytes = new Uint8Array(16)
  globalThis.crypto.getRandomValues(bytes)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

let csrfPromise = null

function readCookie(name) {
  const prefix = `${name}=`
  const cookie = document.cookie
    .split(';')
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix))

  return cookie ? cookie.slice(prefix.length) : null
}

async function ensureCsrfCookie() {
  if (!csrfPromise) {
    csrfPromise = fetch(`${BASE_URL}/sanctum/csrf-cookie`, {
      credentials: 'include',
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error(t('api.errors.csrf'))
        }
      })
      .finally(() => {
        csrfPromise = null
      })
  }

  await csrfPromise
}

async function parseJson(response) {
  if (response.status === 204) return null

  const text = await response.text()

  if (!text) return null

  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function request(path, options = {}, isRetry = false) {
  const method = (options.method || 'GET').toUpperCase()
  const headers = new Headers(options.headers || {})

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  if (!['GET', 'HEAD'].includes(method)) {
    await ensureCsrfCookie()

    const token = readCookie('XSRF-TOKEN')

    if (token) {
      headers.set('X-XSRF-TOKEN', decodeURIComponent(token))
    }
  }

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
  })

  if (response.status === 419 && !isRetry) {
    return request(path, options, true)
  }

  const result = await parseJson(response)

  if (!response.ok) {
    const error = new Error(
      result?.message || t('api.errors.requestFailed', { status: response.status }),
    )
    error.status = response.status
    error.errors = result?.errors || null
    throw error
  }

  return result
}

function withMockDelay(value, delay = 180) {
  return new Promise((resolve) => setTimeout(() => resolve(value), delay))
}

function mockValue(payload, key, fallback = '') {
  if (payload instanceof FormData) return String(payload.get(key) ?? fallback)

  return String(payload?.[key] ?? fallback)
}

function mockParamsValue(payload, key) {
  const value = payload instanceof FormData ? payload.get(key) : payload?.[key]
  if (!value) return null
  if (typeof value === 'object') return value

  try {
    return JSON.parse(String(value))
  } catch {
    return null
  }
}

function mockOtp() {
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(1)
    globalThis.crypto.getRandomValues(bytes)

    return String(bytes[0] % 1000000).padStart(6, '0')
  }

  return String(Math.floor(Math.random() * 1000000)).padStart(6, '0')
}

function mockOtpHash(otp, email) {
  let hash = 2166136261
  const value = `${email}:${otp}`

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }

  return (hash >>> 0).toString(16)
}

function mockValidationError(message, field) {
  const error = new Error(message)
  error.status = 422
  error.errors = { [field]: [message] }

  return error
}

function buildQuery(params = {}) {
  const query = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })

  const serialized = query.toString()
  return serialized ? `?${serialized}` : ''
}

function mockPaginate(rows, params = {}) {
  const page = Math.max(1, Number(params.page) || 1)
  const perPage = Math.max(1, Number(params.per_page) || 20)
  const start = (page - 1) * perPage
  const total = rows.length

  return {
    data: rows.slice(start, start + perPage),
    meta: {
      current_page: page,
      last_page: Math.max(1, Math.ceil(total / perPage)),
      per_page: perPage,
      total,
    },
  }
}

const auditActionKeys = {
  'user.role_updated': 'mock.audit.action.userRoleUpdated',
  'user.verification_updated': 'mock.audit.action.userVerificationUpdated',
  'user.suspended': 'mock.audit.action.userSuspended',
  'user.unsuspended': 'mock.audit.action.userUnsuspended',
  'listing.status_updated': 'mock.audit.action.listingStatusUpdated',
  'listing.deleted': 'mock.audit.action.listingDeleted',
  'listing.restored': 'mock.audit.action.listingRestored',
  'report.resolved': 'mock.audit.action.reportResolved',
  'report.reopened': 'mock.audit.action.reportReopened',
  'comment.deleted': 'mock.audit.action.commentDeleted',
  'order.cancelled': 'mock.audit.action.orderCancelled',
  'order.refunded': 'mock.audit.action.orderRefunded',
}

function mockAudit(state, action, targetType, targetId, meta = {}) {
  state.audit_logs = [
    {
      id: nextNumericId(state.audit_logs),
      public_id: makePublicId(),
      action,
      action_key: auditActionKeys[action] || '',
      actor_id: state.user?.id || 1,
      actor_public_id: state.user?.public_id || publicId('user', state.user?.id ?? 1),
      actor_name: state.user?.name || t('api.defaults.adminName'),
      actor_name_key: state.user?.name_key || '',
      target_type: targetType,
      target_id: targetId,
      target_public_id: publicId(targetType, targetId),
      meta,
      created_at: new Date().toISOString(),
    },
    ...(state.audit_logs || []),
  ]
}

function mockPayload(payload) {
  if (typeof payload === 'string') return { reason: payload }
  if (!payload || typeof payload !== 'object' || payload instanceof FormData) return {}

  return payload
}

function mockUserView(item) {
  const { is_verified, verified, suspended, ...rest } = item

  delete rest.phone
  delete rest.password
  delete rest.remember_token

  return {
    ...rest,
    is_verified: Boolean(is_verified ?? verified),
    suspended: Boolean(suspended),
    suspended_at: item.suspended_at || null,
    phone_masked: item.phone_masked || t('api.defaults.phoneMask'),
    created_at: item.created_at || null,
  }
}

function mockListingView(item) {
  return {
    ...item,
    reports_count: Number(item.reports_count ?? item.reports ?? 0),
    quantity: Number(item.quantity ?? 0),
    quantity_sold: Number(item.quantity_sold ?? 0),
    trashed: Boolean(item.trashed),
  }
}

function mockOrderView(item) {
  return {
    ...item,
    quantity: Number(item.quantity ?? 1),
    amount_xaf: Number(item.amount_xaf ?? 0),
  }
}

function mockWalletView(item) {
  return {
    ...item,
    balance_xaf: Number(item.balance_xaf ?? 0),
  }
}

function mockTransactionView(item) {
  return {
    ...item,
    amount_xaf: Number(item.amount_xaf ?? 0),
    balance_after_xaf: Number(item.balance_after_xaf ?? 0),
  }
}

function ensureMockWallet(state, userId, name, email) {
  let wallet = (state.wallets || []).find((item) => item.user_id === userId)

  if (!wallet) {
    wallet = {
      id: nextNumericId(state.wallets),
      public_id: makePublicId(),
      user_id: userId,
      user_public_id: publicId('user', userId),
      user_name: name || t('api.defaults.memberName'),
      user_email: email || '',
      balance_xaf: 0,
      created_at: new Date().toISOString(),
    }
    state.wallets = [wallet, ...(state.wallets || [])]
  }

  return wallet
}

export async function getSession(cacheBust = false) {
  if (USE_MOCKS) {
    const state = readMock()

    return withMockDelay({
      user: state.user || null,
      wallet: state.wallet || null,
    })
  }

  return request(cacheBust ? `/api/session?_=${Date.now()}` : '/api/session')
}

function mockIsAdminEmail(email) {
  return email === MOCK_ADMIN_EMAIL
}

function mockApplyLogin(email) {
  const state = readMock()
  const admin = mockIsAdminEmail(email)
  const id = admin ? 1 : state.user?.id || 2

  state.user = {
    id,
    public_id: publicId('user', id),
    name: admin ? t('api.defaults.adminName') : t('api.defaults.memberName'),
    name_key: admin ? 'mock.name.admin' : 'mock.name.member',
    email,
    role: admin ? 'admin' : 'member',
    phone_masked: t('api.defaults.demoPhoneMask'),
    verified: true,
  }
  state.wallet = state.wallet || {
    id: 1,
    public_id: publicId('wallet', 1),
    user_id: id,
    user_public_id: publicId('user', id),
    balance_xaf: 45000,
    transactions: [],
  }
  writeMock(state)

  return { user: state.user, wallet: state.wallet }
}

function mockSetLoginOtp(email) {
  const state = readMock()
  const otp = mockOtp()

  state.login_otp = {
    email,
    otp_hash: mockOtpHash(otp, email),
    expires_at: Date.now() + 10 * 60 * 1000,
    attempts: 0,
  }
  writeMock(state)

  return otp
}

export async function login(payload) {
  if (USE_MOCKS) {
    const email = mockValue(payload, 'email').toLowerCase()

    if (mockIsAdminEmail(email)) {
      const otp = mockSetLoginOtp(email)

      return withMockDelay({
        two_factor_required: true,
        email,
        message: t('api.messages.loginOtpSent'),
        ...(MOCK_OTP_DISCLOSURE ? { dev_otp: otp } : {}),
      })
    }

    return withMockDelay(mockApplyLogin(email))
  }

  return request('/api/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function verifyLoginOtp(payload) {
  const email = mockValue(payload, 'email').toLowerCase()
  const otp = mockValue(payload, 'otp')

  if (USE_MOCKS) {
    const state = readMock()
    const record = state.login_otp
    const message = t('api.errors.invalidOtp')

    if (
      !record
      || record.email !== email
      || record.expires_at <= Date.now()
      || record.attempts >= 5
    ) {
      throw mockValidationError(message, 'otp')
    }

    if (record.otp_hash !== mockOtpHash(otp, email)) {
      record.attempts += 1
      writeMock(state)
      throw mockValidationError(message, 'otp')
    }

    delete state.login_otp
    writeMock(state)

    return withMockDelay({
      ...mockApplyLogin(email),
      message: t('api.messages.otpVerified'),
    })
  }

  return request('/api/verify-login-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function register(payload) {
  if (USE_MOCKS) {
    return withMockDelay({
      ok: true,
      message: t('api.messages.accountCreated'),
    })
  }

  return request('/api/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function requestPasswordReset(payload) {
  const email = mockValue(payload, 'email').toLowerCase()

  if (USE_MOCKS) {
    const state = readMock()
    const otp = mockOtp()

    state.password_reset = {
      email,
      otp_hash: mockOtpHash(otp, email),
      expires_at: Date.now() + 10 * 60 * 1000,
      attempts: 0,
    }
    writeMock(state)

    return withMockDelay({
      message: t('api.messages.resetSent'),
      ...(MOCK_OTP_DISCLOSURE ? { dev_otp: otp } : {}),
    })
  }

  return request('/api/forgot-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function verifyPasswordResetOtp(payload) {
  const email = mockValue(payload, 'email').toLowerCase()
  const otp = mockValue(payload, 'otp')

  if (USE_MOCKS) {
    const state = readMock()
    const record = state.password_reset
    const message = t('api.errors.invalidOtp')

    if (
      !record
      || record.email !== email
      || record.expires_at <= Date.now()
      || record.attempts >= 5
    ) {
      throw mockValidationError(message, 'otp')
    }

    if (record.otp_hash !== mockOtpHash(otp, email)) {
      record.attempts += 1
      writeMock(state)
      throw mockValidationError(message, 'otp')
    }

    return withMockDelay({ message: t('api.messages.otpVerified') })
  }

  return request('/api/verify-reset-otp', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function resetPassword(payload) {
  if (USE_MOCKS) {
    const state = readMock()
    const email = mockValue(payload, 'email').toLowerCase()
    const otp = mockValue(payload, 'otp')
    const record = state.password_reset
    const message = t('api.errors.invalidOtp')

    if (
      !record
      || record.email !== email
      || record.expires_at <= Date.now()
      || record.attempts >= 5
      || record.otp_hash !== mockOtpHash(otp, email)
    ) {
      throw mockValidationError(message, 'otp')
    }

    delete state.password_reset
    writeMock(state)

    return withMockDelay({ message: t('api.messages.passwordReset') })
  }

  return request('/api/reset-password', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export async function logout() {
  if (USE_MOCKS) {
    const state = readMock()
    state.user = null
    state.wallet = null
    writeMock(state)

    return withMockDelay({ ok: true })
  }

  return request('/api/logout', {
    method: 'POST',
  })
}

export async function setDemoRole(role) {
  if (USE_MOCKS) {
    const state = readMock()

    const id = role === 'admin' ? 1 : 2

    state.user = {
      ...(state.user || {}),
      id,
      public_id: publicId('user', id),
      name: role === 'admin' ? t('api.defaults.adminName') : t('api.defaults.memberName'),
      name_key: role === 'admin' ? 'mock.name.admin' : 'mock.name.member',
      email: role === 'admin' ? MOCK_ADMIN_EMAIL : 'member@campus.test',
      role,
      phone_masked: t('api.defaults.demoPhoneMask'),
      verified: true,
    }
    writeMock(state)

    return withMockDelay(state.user)
  }

  const session = await getSession()

  return session.user
}

export async function listListings(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = [...(state.listings || [])]

    const search = String(params.search || '').trim().toLowerCase()
    const category = String(params.category || '')
    const sort = String(params.sort || '')

    if (search) {
      results = results.filter((listing) =>
        localizedSearchText(listing, [
          ['title', 'title_key'],
          ['description', 'description_key', 'description_params'],
          ['category', 'category_key'],
        ]).includes(search),
      )
    }

    if (category && category !== 'all') {
      results = results.filter((listing) => listing.category === category)
    }

    if (params.mine) {
      results = results.filter(
        (listing) => listing.seller_public_id === state.user?.public_id,
      )
    }

    if (sort === 'price-asc') {
      results.sort((a, b) => a.price_xaf - b.price_xaf)
    } else if (sort === 'price-desc') {
      results.sort((a, b) => b.price_xaf - a.price_xaf)
    } else {
      results.sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at)),
      )
    }

    return withMockDelay({ data: results })
  }

  const query = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })

  const suffix = query.toString() ? `?${query.toString()}` : ''

  return request(`/api/listings${suffix}`)
}

export async function getListing(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find(
      (item) => item.public_id === id,
    )

    return withMockDelay({ data: listing || null })
  }

  return request(`/api/listings/${id}`)
}

export async function createListing(payload) {
  if (USE_MOCKS) {
    const state = readMock()

    const data = {
      id: nextNumericId(state.listings),
      public_id: makePublicId(),
      title: mockValue(payload, 'title'),
      description: mockValue(payload, 'description'),
      price_xaf: Number(mockValue(payload, 'price_xaf')),
      category: mockValue(payload, 'category', 'other'),
      condition: mockValue(payload, 'condition', 'good'),
      quantity: Math.max(0, Number(mockValue(payload, 'quantity', '1')) || 0),
      quantity_sold: 0,
      art: 'bag',
      image_url: '/images/listings/bookcase.webp',
      seller_id: state.user?.id || 1,
      seller_public_id: state.user?.public_id || publicId('user', state.user?.id ?? 1),
      seller_name: state.user?.name || t('api.defaults.memberName'),
      seller_name_key: state.user?.name_key || 'mock.name.member',
      verified: true,
      reports: 0,
      status: Number(mockValue(payload, 'quantity', '1')) > 0 ? 'active' : 'sold',
      created_at: new Date().toISOString(),
    }

    state.listings = [data, ...(state.listings || [])]
    writeMock(state)

    return withMockDelay({ data }, 320)
  }

  return request('/api/listings', {
    method: 'POST',
    body: payload,
  })
}

export async function updateListing(id, payload) {
  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find((item) => item.public_id === id)
    const data = {
      ...(listing || {}),
      title: mockValue(payload, 'title'),
      title_key: mockValue(payload, 'title_key'),
      description: mockValue(payload, 'description'),
      description_key: mockValue(payload, 'description_key'),
      description_params: mockParamsValue(payload, 'description_params'),
      price_xaf: Number(mockValue(payload, 'price_xaf')),
      category: mockValue(payload, 'category', 'other'),
      condition: mockValue(payload, 'condition', 'good'),
      quantity: Math.max(0, Number(mockValue(payload, 'quantity', '1')) || 0),
      id: listing?.id,
      public_id: listing?.public_id || id,
      status: Number(mockValue(payload, 'quantity', '1')) > 0 ? 'active' : 'sold',
    }

    state.listings = (state.listings || []).map((item) =>
      item.public_id === id ? data : item,
    )
    writeMock(state)

    return withMockDelay({ data }, 320)
  }

  const body = payload instanceof FormData ? payload : new FormData()

  if (!(payload instanceof FormData)) {
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        body.append(key, String(value))
      }
    })
  }

  if (!body.has('_method')) {
    body.append('_method', 'PUT')
  }

  return request(`/api/listings/${id}`, {
    method: 'POST',
    body,
  })
}

export async function deleteListing(id) {
  if (USE_MOCKS) {
    const state = readMock()
    state.listings = (state.listings || []).filter(
      (item) => item.public_id !== id,
    )
    writeMock(state)

    return withMockDelay({ ok: true })
  }

  return request(`/api/listings/${id}`, {
    method: 'DELETE',
  })
}

export async function reportListing(id, reason) {
  if (USE_MOCKS) {
    const state = readMock()
    state.listings = (state.listings || []).map((item) =>
      item.public_id === id
        ? { ...item, reports: Number(item.reports_count ?? item.reports ?? 0) + 1, reports_count: Number(item.reports_count ?? item.reports ?? 0) + 1 }
        : item,
    )
    writeMock(state)

    return withMockDelay({ ok: true })
  }

  return request(`/api/listings/${id}/report`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  })
}

export async function listComments(listingId) {
  if (USE_MOCKS) {
    const state = readMock()

    return withMockDelay({
      data: (state.comments || []).filter(
        (item) => item.listing_public_id === listingId,
      ),
    })
  }

  return request(`/api/listings/${listingId}/comments`)
}

export async function addComment(listingId, body) {
  if (USE_MOCKS) {
    const state = readMock()

    const listing = (state.listings || []).find((item) => item.public_id === listingId)

    const data = {
      id: nextNumericId(state.comments),
      public_id: makePublicId(),
      listing_id: listing?.id,
      listing_public_id: listingId,
      listing_title: listing?.title || '',
      listing_title_key: listing?.title_key || '',
      user_id: state.user?.id,
      user_public_id: state.user?.public_id || publicId('user', state.user?.id ?? 1),
      author_name: state.user?.name || t('api.defaults.memberName'),
      author_name_key: state.user?.name_key || 'mock.name.member',
      body,
      created_at: new Date().toISOString(),
    }

    state.comments = [data, ...(state.comments || [])]
    writeMock(state)

    return withMockDelay({ data })
  }

  return request(`/api/listings/${listingId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  })
}

export async function createOrder(listingId, idempotencyKey, quantity = 1) {
  const orderQuantity = Math.max(1, Number(quantity) || 1)

  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find((item) => item.public_id === listingId)
    const existing = (state.orders || []).find(
      (item) => item.idempotency_key === idempotencyKey,
    )

    if (existing) {
      if (
        (existing.buyer_public_id ?? state.user?.public_id ?? publicId('user', 1))
          !== (state.user?.public_id ?? publicId('user', 1))
        || (existing.listing_public_id || publicId('listing', existing.listing_id)) !== (listing?.public_id || listingId)
        || Number(existing.quantity ?? 1) !== orderQuantity
      ) {
        throw new Error(t('api.errors.idempotencyKeyInUse'))
      }

      return withMockDelay({ data: existing, replayed: true })
    }

    if (!listing) {
      throw new Error(t('api.errors.listingNotFound'))
    }

    if (listing.status === 'sold' || Number(listing.quantity ?? 1) < orderQuantity) {
      throw new Error(t('api.errors.insufficientStock'))
    }

    const unitPrice = Number(listing.price_xaf || 0)

    const buyerId = state.user?.id ?? 1
    const data = {
      id: nextNumericId(state.orders),
      public_id: makePublicId(),
      listing_id: listing.id,
      listing_public_id: listing.public_id,
      buyer_id: buyerId,
      buyer_public_id: state.user?.public_id || publicId('user', buyerId),
      seller_id: listing.seller_id,
      seller_public_id: listing.seller_public_id || publicId('user', listing.seller_id ?? 1),
      listing_title: listing.title,
      seller_name: listing.seller_name || t('api.defaults.memberName'),
      quantity: orderQuantity,
      unit_price_xaf: unitPrice,
      amount_xaf: unitPrice * orderQuantity,
      status: 'pending',
      idempotency_key: idempotencyKey,
      created_at: new Date().toISOString(),
    }

    state.orders = [data, ...(state.orders || [])]
    writeMock(state)

    return withMockDelay({ data })
  }

  return request('/api/orders', {
    method: 'POST',
    body: JSON.stringify({
      listing_public_id: listingId,
      quantity: orderQuantity,
      idempotency_key: idempotencyKey,
    }),
  })
}

export async function payOrder(orderId, idempotencyKey) {
  if (USE_MOCKS) {
    const state = readMock()
    const order = (state.orders || []).find((item) => item.public_id === orderId)

    if (!order) {
      throw new Error(t('api.errors.orderNotFound'))
    }

    if (order.status === 'paid') {
      if (order.payment_idempotency_key !== idempotencyKey) {
        throw new Error(t('api.errors.idempotencyKeyInUse'))
      }

      return withMockDelay({ data: order, replayed: true })
    }

    const keyOwner = (state.orders || []).find(
      (item) => item.payment_idempotency_key === idempotencyKey && item.public_id !== orderId,
    )

    if (keyOwner) {
      throw new Error(t('api.errors.idempotencyKeyInUse'))
    }

    const listing = (state.listings || []).find((item) => item.public_id === order.listing_public_id)

    if (!listing) {
      throw new Error(t('api.errors.listingNotFound'))
    }

    const quantity = Number(order.quantity ?? 1)

    if (Number(listing.quantity ?? 1) < quantity) {
      throw new Error(t('api.errors.insufficientPaymentStock'))
    }

    const amount = Number(order.amount_xaf ?? 0)
    const balance = Number(state.wallet?.balance_xaf || 0)

    if (balance < amount) {
      throw new Error(t('api.errors.insufficientBalance'))
    }

    const paidOrder = {
      ...order,
      status: 'paid',
      payment_idempotency_key: idempotencyKey,
      paid_at: new Date().toISOString(),
    }
    const remaining = Math.max(0, Number(listing.quantity ?? 1) - quantity)
    const newBalance = balance - amount

    state.orders = (state.orders || []).map((item) =>
      item.public_id === orderId ? paidOrder : item,
    )

    state.listings = (state.listings || []).map((item) =>
      item.public_id === order.listing_public_id
        ? {
            ...item,
            quantity: remaining,
            quantity_sold: Number(item.quantity_sold || 0) + quantity,
            status: remaining === 0 ? 'sold' : 'active',
          }
        : item,
    )

    state.wallet = {
      ...(state.wallet || {}),
      balance_xaf: newBalance,
      currency: 'XAF',
      transactions: [
        {
          id: nextNumericId(state.wallet?.transactions),
          public_id: makePublicId(),
          user_id: state.user?.id,
          user_public_id: state.user?.public_id || publicId('user', state.user?.id ?? 1),
          order_id: order.id,
          order_public_id: order.public_id,
          type: 'payment',
          amount_xaf: -amount,
          balance_after_xaf: newBalance,
          reference: `payment:${idempotencyKey}`,
          created_at: new Date().toISOString(),
        },
        ...(state.wallet?.transactions || []),
      ],
    }

    writeMock(state)

    return withMockDelay({ data: paidOrder, replayed: false })
  }

  return request(`/api/orders/${orderId}/pay`, {
    method: 'POST',
    body: JSON.stringify({ idempotency_key: idempotencyKey }),
  })
}

export async function listOrders() {
  if (USE_MOCKS) {
    const state = readMock()

    return withMockDelay({ data: state.orders || [] })
  }

  return request('/api/orders')
}

export async function getWallet() {
  if (USE_MOCKS) {
    const state = readMock()

    return withMockDelay({
      data: state.wallet || { balance_xaf: 0, currency: 'XAF', transactions: [] },
    })
  }

  return request('/api/wallet')
}

export async function topUpWallet(amountXaf, idempotencyKey) {
  if (USE_MOCKS) {
    const state = readMock()
    const reference = `topup:${idempotencyKey}`
    const existing = (state.wallet?.transactions || []).find(
      (transaction) => transaction.reference === reference,
    )

    if (existing) {
      if (Number(existing.amount_xaf) !== Number(amountXaf)) {
        throw new Error(t('api.errors.idempotencyKeyInUse'))
      }

      return withMockDelay({ data: state.wallet, replayed: true })
    }

    const balance = Number(state.wallet?.balance_xaf || 0) + Number(amountXaf)

    state.wallet = {
      ...(state.wallet || {}),
      balance_xaf: balance,
      currency: 'XAF',
      transactions: [
        {
          id: nextNumericId(state.wallet?.transactions),
          public_id: makePublicId(),
          user_id: state.user?.id,
          user_public_id: state.user?.public_id || publicId('user', state.user?.id ?? 1),
          order_id: null,
          order_public_id: null,
          type: 'topup',
          amount_xaf: Number(amountXaf),
          balance_after_xaf: balance,
          reference,
          created_at: new Date().toISOString(),
        },
        ...(state.wallet?.transactions || []),
      ],
    }
    writeMock(state)

    return withMockDelay({ data: state.wallet, replayed: false })
  }

  return request('/api/wallet/topup', {
    method: 'POST',
    body: JSON.stringify({
      amount_xaf: amountXaf,
      idempotency_key: idempotencyKey,
    }),
  })
}

export async function adminDashboard() {
  if (USE_MOCKS) {
    const state = readMock()
    const reports = state.reports || []
    const openReports = reports.filter((item) => item.status === 'open').length
    const totalBalanceXaf = (state.wallets || []).reduce(
      (sum, item) => sum + Number(item.balance_xaf || 0),
      0,
    )

    return withMockDelay({
      users: (state.users || []).length,
      listings: (state.listings || []).length,
      orders: (state.orders || []).length,
      reports: reports.length,
      pending_reports: openReports,
      open_reports: openReports,
      total_balance_xaf: totalBalanceXaf,
      recent_audit_logs: mockPaginate(state.audit_logs || [], { per_page: 10 }),
    })
  }

  return request('/api/admin/dashboard')
}

export async function adminUsers(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = (state.users || []).map(mockUserView)
    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['name', 'name_key'],
          ['email'],
        ]).includes(search),
      )
    }

    if (params.role) {
      results = results.filter((item) => item.role === params.role)
    }

    if (params.verified !== undefined && params.verified !== null && params.verified !== '') {
      const expected = String(params.verified) === 'true' || params.verified === true
      results = results.filter((item) => item.is_verified === expected)
    }

    if (params.suspended !== undefined && params.suspended !== null && params.suspended !== '') {
      const expected = String(params.suspended) === 'true' || params.suspended === true
      results = results.filter((item) => item.suspended === expected)
    }

    if (params.sort === 'name') {
      results.sort((a, b) =>
        String(displayValue(a, 'name', 'name_key')).localeCompare(
          String(displayValue(b, 'name', 'name_key')),
        ),
      )
    } else if (params.sort === 'role') {
      results.sort((a, b) => String(a.role).localeCompare(String(b.role)))
    } else {
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/users${buildQuery(params)}`)
}

export async function adminUser(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const user = (state.users || []).find((item) => item.public_id === id)

    return withMockDelay({ data: user ? mockUserView(user) : null })
  }

  return request(`/api/admin/users/${id}`)
}

export async function updateAdminUserRole(id, role) {
  if (USE_MOCKS) {
    const state = readMock()
    const target = (state.users || []).find((item) => item.public_id === id)

    if (!target) throw new Error(t('api.errors.userNotFound'))
    if (target.public_id === state.user?.public_id) throw new Error(t('api.errors.ownRole'))
    if (target.role === 'admin' && role !== 'admin') {
      const adminCount = (state.users || []).filter((item) => item.role === 'admin').length
      if (adminCount <= 1) throw new Error(t('api.errors.lastAdmin'))
    }

    const from = target.role
    target.role = role
    state.users = (state.users || []).map((item) => (item.id === target.id ? target : item))
    mockAudit(state, 'user.role_updated', 'user', target.id, { from, to: role })
    writeMock(state)

    return withMockDelay({ data: mockUserView(target) })
  }

  return request(`/api/admin/users/${id}/role`, {
    method: 'PATCH',
    body: JSON.stringify({ role }),
  })
}

export async function updateAdminUserVerification(id, isVerified) {
  if (USE_MOCKS) {
    const state = readMock()
    const target = (state.users || []).find((item) => item.public_id === id)

    if (!target) throw new Error(t('api.errors.userNotFound'))
    const from = Boolean(target.is_verified ?? target.verified)
    target.is_verified = Boolean(isVerified)
    target.verified = Boolean(isVerified)
    state.users = (state.users || []).map((item) => (item.id === target.id ? target : item))
    mockAudit(state, 'user.verification_updated', 'user', target.id, {
      from,
      to: Boolean(isVerified),
    })
    writeMock(state)

    return withMockDelay({ data: mockUserView(target) })
  }

  return request(`/api/admin/users/${id}/verification`, {
    method: 'PATCH',
    body: JSON.stringify({ is_verified: Boolean(isVerified) }),
  })
}

export async function suspendAdminUser(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const target = (state.users || []).find((item) => item.public_id === id)

    if (!target) throw new Error(t('api.errors.userNotFound'))
    if (target.public_id === state.user?.public_id) throw new Error(t('api.errors.ownSuspension'))

    target.suspended = true
    target.suspended_at = new Date().toISOString()
    state.users = (state.users || []).map((item) => (item.id === target.id ? target : item))
    mockAudit(state, 'user.suspended', 'user', target.id, { reason: body.reason || '' })
    writeMock(state)

    return withMockDelay({ data: mockUserView(target) })
  }

  return request(`/api/admin/users/${id}/suspend`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function unsuspendAdminUser(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const target = (state.users || []).find((item) => item.public_id === id)

    if (!target) throw new Error(t('api.errors.userNotFound'))

    target.suspended = false
    target.suspended_at = null
    state.users = (state.users || []).map((item) => (item.id === target.id ? target : item))
    mockAudit(state, 'user.unsuspended', 'user', target.id, { reason: body.reason || '' })
    writeMock(state)

    return withMockDelay({ data: mockUserView(target) })
  }

  return request(`/api/admin/users/${id}/unsuspend`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function adminListings(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = (state.listings || []).map(mockListingView)
    const search = String(params.search || '').trim().toLowerCase()

    if (params.trashed === true || params.trashed === 'true') {
      results = results.filter((item) => item.trashed)
    } else {
      results = results.filter((item) => !item.trashed)
    }

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['title', 'title_key'],
          ['description', 'description_key', 'description_params'],
        ]).includes(search),
      )
    }

    if (params.status) {
      results = results.filter((item) => item.status === params.status)
    }

    if (params.reported === true || params.reported === 'true') {
      results = results.filter((item) => item.reports_count > 0)
    }

    if (params.sort === 'price') {
      results.sort((a, b) => Number(a.price_xaf) - Number(b.price_xaf))
    } else if (params.sort === 'reports') {
      results.sort((a, b) => b.reports_count - a.reports_count)
    } else {
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/listings${buildQuery(params)}`)
}

export async function adminListing(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find((item) => item.public_id === id)

    return withMockDelay({ data: listing ? mockListingView(listing) : null })
  }

  return request(`/api/admin/listings/${id}`)
}

export async function updateAdminListingStatus(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find((item) => item.public_id === id)

    if (!listing) throw new Error(t('api.errors.listingNotFound'))
    if (body.status === 'active' && Number(listing.quantity || 0) <= 0) {
      throw new Error(t('api.errors.soldOutActivation'))
    }

    const from = listing.status
    listing.status = body.status
    state.listings = (state.listings || []).map((item) => (item.id === listing.id ? listing : item))
    mockAudit(state, 'listing.status_updated', 'listing', listing.id, {
      from,
      to: body.status,
      reason: body.reason || '',
    })
    writeMock(state)

    return withMockDelay({ data: mockListingView(listing) })
  }

  return request(`/api/admin/listings/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function deleteAdminListing(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find((item) => item.public_id === id)

    if (!listing) throw new Error(t('api.errors.listingNotFound'))

    listing.trashed = true
    listing.status = 'hidden'
    state.listings = (state.listings || []).map((item) => (item.id === listing.id ? listing : item))
    mockAudit(state, 'listing.deleted', 'listing', listing.id, { reason: body.reason || '' })
    writeMock(state)

    return withMockDelay({ ok: true, image_url: listing.image_url || null })
  }

  return request(`/api/admin/listings/${id}`, {
    method: 'DELETE',
    body: JSON.stringify(body),
  })
}

export async function restoreAdminListing(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const listing = (state.listings || []).find((item) => item.public_id === id)

    if (!listing) throw new Error(t('api.errors.listingNotFound'))

    listing.trashed = false
    state.listings = (state.listings || []).map((item) => (item.id === listing.id ? listing : item))
    mockAudit(state, 'listing.restored', 'listing', listing.id, { reason: body.reason || '' })
    writeMock(state)

    return withMockDelay({ data: mockListingView(listing) })
  }

  return request(`/api/admin/listings/${id}/restore`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function moderateListing(id) {
  return deleteAdminListing(id)
}

export async function adminReports(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = [...(state.reports || [])]
    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['reason', 'reason_key', 'reason_params'],
          ['listing_title', 'listing_title_key'],
        ]).includes(search),
      )
    }

    if (params.status) {
      results = results.filter((item) => item.status === params.status)
    }

    if (params.sort === 'status') {
      results.sort((a, b) => String(a.status).localeCompare(String(b.status)))
    } else {
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/reports${buildQuery(params)}`)
}

export async function adminReport(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const report = (state.reports || []).find((item) => item.public_id === id)

    return withMockDelay({ data: report || null })
  }

  return request(`/api/admin/reports/${id}`)
}

export async function resolveAdminReport(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const report = (state.reports || []).find((item) => item.public_id === id)

    if (!report) throw new Error(t('api.errors.reportNotFound'))

    report.status = body.resolution || 'resolved'
    report.resolved_by = state.user?.id || 1
    report.resolved_by_public_id = state.user?.public_id || publicId('user', state.user?.id ?? 1)
    report.resolved_at = new Date().toISOString()
    report.resolution_note = body.resolution_note || ''
    state.reports = (state.reports || []).map((item) => (item.id === report.id ? report : item))
    mockAudit(state, 'report.resolved', 'report', report.id, {
      resolution: report.status,
      note: report.resolution_note,
    })
    writeMock(state)

    return withMockDelay({ data: report })
  }

  return request(`/api/admin/reports/${id}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function reopenAdminReport(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const report = (state.reports || []).find((item) => item.public_id === id)

    if (!report) throw new Error(t('api.errors.reportNotFound'))

    report.status = 'open'
    report.resolved_by = null
    report.resolved_by_public_id = null
    report.resolved_at = null
    report.resolution_note = null
    state.reports = (state.reports || []).map((item) => (item.id === report.id ? report : item))
    mockAudit(state, 'report.reopened', 'report', report.id, { reason: body.reason || '' })
    writeMock(state)

    return withMockDelay({ data: report })
  }

  return request(`/api/admin/reports/${id}/reopen`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function adminComments(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = [...(state.comments || [])]
    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['body', 'body_key', 'body_params'],
          ['author_name', 'author_name_key'],
        ]).includes(search),
      )
    }

    if (params.listing_public_id) {
      results = results.filter((item) => item.listing_public_id === params.listing_public_id)
    }

    results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/comments${buildQuery(params)}`)
}

export async function adminComment(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const comment = (state.comments || []).find((item) => item.public_id === id)

    return withMockDelay({ data: comment || null })
  }

  return request(`/api/admin/comments/${id}`)
}

export async function deleteAdminComment(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const comment = (state.comments || []).find((item) => item.public_id === id)

    if (!comment) throw new Error(t('api.errors.commentNotFound'))

    state.comments = (state.comments || []).filter((item) => item.id !== comment.id)
    mockAudit(state, 'comment.deleted', 'comment', comment.id, {
      reason: body.reason || '',
      listing_public_id: comment.listing_public_id,
    })
    writeMock(state)

    return withMockDelay({ ok: true })
  }

  return request(`/api/admin/comments/${id}`, {
    method: 'DELETE',
    body: JSON.stringify(body),
  })
}

export async function adminOrders(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = (state.orders || []).map(mockOrderView)
    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['listing_title', 'listing_title_key'],
          ['buyer_name', 'buyer_name_key'],
          ['seller_name', 'seller_name_key'],
        ]).includes(search),
      )
    }

    if (params.status) {
      results = results.filter((item) => item.status === params.status)
    }

    if (params.buyer_public_id) {
      results = results.filter((item) => item.buyer_public_id === params.buyer_public_id)
    }

    if (params.seller_public_id) {
      results = results.filter((item) => item.seller_public_id === params.seller_public_id)
    }

    if (params.sort === 'amount') {
      results.sort((a, b) => b.amount_xaf - a.amount_xaf)
    } else {
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/orders${buildQuery(params)}`)
}

export async function adminOrder(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const order = (state.orders || []).find((item) => item.public_id === id)

    return withMockDelay({ data: order ? mockOrderView(order) : null })
  }

  return request(`/api/admin/orders/${id}`)
}

export async function cancelAdminOrder(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const order = (state.orders || []).find((item) => item.public_id === id)

    if (!order) throw new Error(t('api.errors.orderNotFound'))
    if (order.status !== 'pending') throw new Error(t('api.errors.onlyPendingCancellation'))

    order.status = 'cancelled'
    state.orders = (state.orders || []).map((item) => (item.id === order.id ? order : item))
    mockAudit(state, 'order.cancelled', 'order', order.id, { reason: body.reason || '' })
    writeMock(state)

    return withMockDelay({ data: mockOrderView(order) })
  }

  return request(`/api/admin/orders/${id}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

export async function refundAdminOrder(id, payload) {
  const body = mockPayload(payload)

  if (USE_MOCKS) {
    const state = readMock()
    const order = (state.orders || []).find((item) => item.public_id === id)

    if (!order) throw new Error(t('api.errors.orderNotFound'))

    const key = String(body.idempotency_key || '').trim()
    if (!key) throw new Error(t('api.errors.idempotencyKeyRequired'))

    const reference = `refund:${key}`
    const existing = (state.transactions || []).find((item) => item.reference === reference)

    if (existing) {
      if (existing.order_id !== order.id || existing.user_id !== order.buyer_id) {
        throw new Error(t('api.errors.idempotencyKeyInUse'))
      }

      return withMockDelay({ data: mockOrderView(order), replayed: true })
    }

    if (order.status !== 'paid') throw new Error(t('api.errors.onlyPaidRefund'))

    const buyer = ensureMockWallet(state, order.buyer_id, order.buyer_name, '')
    const seller = ensureMockWallet(state, order.seller_id, order.seller_name, '')
    const amount = Number(order.amount_xaf || 0)

    if (Number(seller.balance_xaf || 0) < amount) {
      throw new Error(t('api.errors.insufficientRefundBalance'))
    }

    buyer.balance_xaf = Number(buyer.balance_xaf || 0) + amount
    seller.balance_xaf = Number(seller.balance_xaf || 0) - amount

    state.wallets = (state.wallets || []).map((item) => {
      if (item.user_id === buyer.user_id) return buyer
      if (item.user_id === seller.user_id) return seller
      return item
    })

    if (state.wallet && state.wallet.user_id === buyer.user_id) {
      state.wallet = { ...state.wallet, balance_xaf: buyer.balance_xaf }
    }

    state.transactions = [
      {
        id: nextNumericId(state.transactions),
        public_id: makePublicId(),
        user_id: buyer.user_id,
        user_public_id: buyer.user_public_id || publicId('user', buyer.user_id),
        user_name: buyer.user_name,
        order_id: order.id,
        order_public_id: order.public_id,
        type: 'refund',
        amount_xaf: amount,
        balance_after_xaf: buyer.balance_xaf,
        reference,
        created_at: new Date().toISOString(),
      },
      {
        id: nextNumericId(state.transactions) + 1,
        public_id: makePublicId(),
        user_id: seller.user_id,
        user_public_id: seller.user_public_id || publicId('user', seller.user_id),
        user_name: seller.user_name,
        order_id: order.id,
        order_public_id: order.public_id,
        type: 'refund_debit',
        amount_xaf: -amount,
        balance_after_xaf: seller.balance_xaf,
        reference: `refund-seller:${key}`,
        created_at: new Date().toISOString(),
      },
      ...(state.transactions || []),
    ]

    order.status = 'refunded'
    state.orders = (state.orders || []).map((item) => (item.id === order.id ? order : item))
    mockAudit(state, 'order.refunded', 'order', order.id, {
      reason: body.reason || '',
      idempotency_key: key,
    })
    writeMock(state)

    return withMockDelay({ data: mockOrderView(order), replayed: false })
  }

  return request(`/api/admin/orders/${id}/refund`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function adminWallets(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = (state.wallets || []).map(mockWalletView)
    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['user_name', 'user_name_key'],
          ['user_email'],
        ]).includes(search),
      )
    }

    if (params.sort === 'balance') {
      results.sort((a, b) => b.balance_xaf - a.balance_xaf)
    } else {
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/wallets${buildQuery(params)}`)
}

export async function adminWallet(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const wallet = (state.wallets || []).find(
      (item) => item.public_id === id || item.user_public_id === id,
    )

    return withMockDelay({ data: wallet ? mockWalletView(wallet) : null })
  }

  return request(`/api/admin/wallets/${id}`)
}

export async function adminTransactions(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = (state.transactions || []).map(mockTransactionView)

    if (params.user_public_id) {
      results = results.filter((item) => item.user_public_id === params.user_public_id)
    }

    if (params.order_public_id) {
      results = results.filter((item) => item.order_public_id === params.order_public_id)
    }

    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) => String(item.reference || '').toLowerCase().includes(search))
    }

    if (params.type) {
      results = results.filter((item) => item.type === params.type)
    }

    if (params.sort === 'amount') {
      results.sort((a, b) => Math.abs(b.amount_xaf) - Math.abs(a.amount_xaf))
    } else {
      results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))
    }

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/transactions${buildQuery(params)}`)
}

export async function adminAuditLogs(params = {}) {
  if (USE_MOCKS) {
    const state = readMock()
    let results = [...(state.audit_logs || [])].map((item) => ({
      ...item,
      actor_name: item.actor_name || item.actor || t('api.defaults.adminName'),
    }))
    const search = String(params.search || '').trim().toLowerCase()

    if (search) {
      results = results.filter((item) =>
        localizedSearchText(item, [
          ['action', 'action_key'],
          ['actor_name', 'actor_name_key'],
        ]).includes(search),
      )
    }

    if (params.action) {
      const wanted = String(params.action)
      results = results.filter(
        (item) =>
          item.action === wanted ||
          item.action_key === wanted ||
          displayValue(item, 'action', 'action_key') === wanted,
      )
    }

    if (params.actor_public_id) {
      results = results.filter((item) => item.actor_public_id === params.actor_public_id)
    }

    if (params.from) {
      results = results.filter((item) => String(item.created_at) >= String(params.from))
    }

    if (params.to) {
      results = results.filter((item) => String(item.created_at) <= `${String(params.to)}T23:59:59Z`)
    }

    results.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))

    return withMockDelay(mockPaginate(results, params))
  }

  return request(`/api/admin/audit-logs${buildQuery(params)}`)
}

export async function adminAuditLog(id) {
  if (USE_MOCKS) {
    const state = readMock()
    const log = (state.audit_logs || []).find((item) => item.public_id === id)

    return withMockDelay({ data: log || null })
  }

  return request(`/api/admin/audit-logs/${id}`)
}

export const api = {
  getSession,
  login,
  verifyLoginOtp,
  register,
  requestPasswordReset,
  verifyPasswordResetOtp,
  resetPassword,
  logout,
  setDemoRole,
  listListings,
  getListing,
  createListing,
  updateListing,
  deleteListing,
  reportListing,
  listComments,
  addComment,
  createOrder,
  payOrder,
  listOrders,
  getWallet,
  topUpWallet,
  adminDashboard,
  adminUsers,
  adminUser,
  updateAdminUserRole,
  updateAdminUserVerification,
  suspendAdminUser,
  unsuspendAdminUser,
  adminListings,
  adminListing,
  updateAdminListingStatus,
  deleteAdminListing,
  restoreAdminListing,
  moderateListing,
  adminReports,
  adminReport,
  resolveAdminReport,
  reopenAdminReport,
  adminComments,
  adminComment,
  deleteAdminComment,
  adminOrders,
  adminOrder,
  cancelAdminOrder,
  refundAdminOrder,
  adminWallets,
  adminWallet,
  adminTransactions,
  adminAuditLogs,
  adminAuditLog,
  categories: getMockCategories,
}
