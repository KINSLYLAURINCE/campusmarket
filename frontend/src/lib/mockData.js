import { t } from '../i18n/LocaleContext'

const STORAGE_KEY = 'campusmarket:mock:v3'

const UUID_PREFIX = '00000000-0000-4000-8000-'

const PUBLIC_ID_KINDS = {
  user: 1,
  listing: 2,
  order: 3,
  report: 4,
  comment: 5,
  wallet: 6,
  transaction: 7,
  audit: 8,
}

export function publicId(kind, id) {
  const namespace = PUBLIC_ID_KINDS[kind] ?? 0
  const sequence = Number.isFinite(Number(id)) ? Number(id) : 0
  return `${UUID_PREFIX}${String(namespace * 1000 + sequence).padStart(12, '0')}`
}

function makeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  const bytes = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes)
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function canonicalFromKey(key) {
  const last = String(key).split('.').pop()
  return last.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()
}

function canonicalizeState(state) {
  return {
    ...state,
    listings: (state.listings || []).map((item) => {
      const next = { ...item }
      if (next.category_key) next.category = canonicalFromKey(next.category_key)
      if (next.condition_key) next.condition = canonicalFromKey(next.condition_key)
      if (next.status === 'available') next.status = 'active'
      return next
    }),
  }
}

function adminUser(id, name, email, role = 'member', isVerified = true, nameKey = '') {
  return {
    id,
    public_id: publicId('user', id),
    name,
    name_key: nameKey,
    email,
    role,
    campus: 'Yaoundé',
    student_level: 'Master',
    is_verified: isVerified,
    is_suspended: false,
    sold_count: 0,
    joined_at: '2026-02-11T10:00:00Z',
  }
}

export function mockCategories() {
  return ['books', 'electronics', 'furniture', 'clothing', 'services', 'other']
}

function audit(id, action, actionKey, actorName, actorNameKey, targetType, targetId, createdAt, meta = {}) {
  return {
    id,
    public_id: publicId('audit', id),
    action,
    action_key: actionKey,
    actor_id: 1,
    actor_public_id: publicId('user', 1),
    actor_name: actorName,
    actor_name_key: actorNameKey,
    target_type: targetType,
    target_id: targetId,
    target_public_id: publicId(targetType, targetId),
    meta,
    created_at: createdAt,
  }
}

function wallet(id, userId, name, email, balanceXaf, createdAt, nameKey = '') {
  return {
    id,
    public_id: publicId('wallet', id),
    user_id: userId,
    user_public_id: publicId('user', userId),
    user_name: name,
    user_name_key: nameKey,
    user_email: email,
    balance_xaf: balanceXaf,
    created_at: createdAt,
  }
}

function seed() {
  const names = {
    admin: t('mock.name.admin'),
    amina: t('mock.name.amina'),
    brian: t('mock.name.brian'),
    claire: t('mock.name.claire'),
    diane: t('mock.name.diane'),
    esther: t('mock.name.esther'),
    frank: t('mock.name.frank'),
    system: t('mock.name.system'),
  }
  const nameKeys = {
    admin: 'mock.name.admin',
    amina: 'mock.name.amina',
    brian: 'mock.name.brian',
    claire: 'mock.name.claire',
    diane: 'mock.name.diane',
    esther: 'mock.name.esther',
    frank: 'mock.name.frank',
    system: 'mock.name.system',
  }
  const titles = {
    laptop: 'laptop',
    notes: 'notes',
    desk: 'desk',
    calculator: 'calculator',
  }
  const titleKeys = {
    laptop: 'mock.listing.title.laptop',
    notes: 'mock.listing.title.notes',
    desk: 'mock.listing.title.desk',
    calculator: 'mock.listing.title.calculator',
  }
  const categories = {
    books: 'books',
    electronics: 'electronics',
    furniture: 'furniture',
  }
  const conditions = {
    likeNew: 'like_new',
    good: 'good',
  }

  return {
    user: adminUser(1, names.admin, 'admin@campusmarket.test', 'admin', true, nameKeys.admin),
    wallet: wallet(1, 1, names.admin, 'admin@campusmarket.test', 120000, '2026-01-01T00:00:00Z', nameKeys.admin),
    users: [
      adminUser(1, names.admin, 'admin@campusmarket.test', 'admin', true, nameKeys.admin),
      adminUser(2, names.amina, 'amina@campusmarket.test', 'member', true, nameKeys.amina),
      adminUser(3, names.brian, 'brian@campusmarket.test', 'member', true, nameKeys.brian),
      adminUser(4, names.claire, 'claire@campusmarket.test', 'member', true, nameKeys.claire),
      adminUser(5, names.diane, 'diane@campusmarket.test', 'member', true, nameKeys.diane),
      adminUser(6, names.esther, 'esther@campusmarket.test', 'member', true, nameKeys.esther),
      adminUser(7, names.frank, 'frank@campusmarket.test', 'member', true, nameKeys.frank),
    ],
    listings: [
      {
        id: 1,
        public_id: publicId('listing', 1),
        seller_id: 2,
        seller_public_id: publicId('user', 2),
        seller_name: names.amina,
        seller_name_key: nameKeys.amina,
        title: titles.laptop,
        title_key: titleKeys.laptop,
        description: t('mock.listing.description.laptop'),
        description_key: 'mock.listing.description.laptop',
        price_xaf: 245000,
        category: categories.electronics,
        category_key: 'mock.category.electronics',
        course_code: 'CS301',
        condition: conditions.likeNew,
        condition_key: 'mock.listing.condition.likeNew',
        campus: 'Yaoundé',
        meeting_point: t('mock.listing.meetingPoint.library'),
        meeting_point_key: 'mock.listing.meetingPoint.library',
        image_url: '',
        status: 'active',
        views_count: 128,
        reports_count: 2,
        created_at: '2026-05-12T09:30:00Z',
      },
      {
        id: 2,
        public_id: publicId('listing', 2),
        seller_id: 3,
        seller_public_id: publicId('user', 3),
        seller_name: names.brian,
        seller_name_key: nameKeys.brian,
        title: titles.notes,
        title_key: titleKeys.notes,
        description: t('mock.listing.description.notes'),
        description_key: 'mock.listing.description.notes',
        price_xaf: 5000,
        category: categories.books,
        category_key: 'mock.category.books',
        course_code: 'MATH201',
        condition: conditions.good,
        condition_key: 'mock.listing.condition.good',
        campus: 'Douala',
        meeting_point: t('mock.listing.meetingPoint.cafeteria'),
        meeting_point_key: 'mock.listing.meetingPoint.cafeteria',
        image_url: '',
        status: 'active',
        views_count: 54,
        reports_count: 0,
        created_at: '2026-06-02T14:15:00Z',
      },
      {
        id: 3,
        public_id: publicId('listing', 3),
        seller_id: 4,
        seller_public_id: publicId('user', 4),
        seller_name: names.claire,
        seller_name_key: nameKeys.claire,
        title: titles.desk,
        title_key: titleKeys.desk,
        description: t('mock.listing.description.desk'),
        description_key: 'mock.listing.description.desk',
        price_xaf: 35000,
        category: categories.furniture,
        category_key: 'mock.category.furniture',
        course_code: '',
        condition: conditions.good,
        condition_key: 'mock.listing.condition.good',
        campus: 'Yaoundé',
        meeting_point: t('mock.listing.meetingPoint.hostel'),
        meeting_point_key: 'mock.listing.meetingPoint.hostel',
        image_url: '',
        status: 'sold',
        views_count: 89,
        reports_count: 0,
        created_at: '2026-06-18T11:00:00Z',
      },
      {
        id: 4,
        public_id: publicId('listing', 4),
        seller_id: 5,
        seller_public_id: publicId('user', 5),
        seller_name: names.diane,
        seller_name_key: nameKeys.diane,
        title: titles.calculator,
        title_key: titleKeys.calculator,
        description: t('mock.listing.description.calculator'),
        description_key: 'mock.listing.description.calculator',
        price_xaf: 12000,
        category: categories.electronics,
        category_key: 'mock.category.electronics',
        course_code: 'CHEM101',
        condition: conditions.likeNew,
        condition_key: 'mock.listing.condition.likeNew',
        campus: 'Douala',
        meeting_point: t('mock.listing.meetingPoint.lab'),
        meeting_point_key: 'mock.listing.meetingPoint.lab',
        image_url: '',
        status: 'active',
        views_count: 31,
        reports_count: 0,
        created_at: '2026-07-01T08:45:00Z',
      },
    ],
    orders: [
      {
        id: 11,
        public_id: publicId('order', 11),
        listing_id: 1,
        listing_public_id: publicId('listing', 1),
        title: titles.laptop,
        title_key: titleKeys.laptop,
        buyer_id: 6,
        buyer_public_id: publicId('user', 6),
        buyer_name: names.esther,
        buyer_name_key: nameKeys.esther,
        seller_id: 2,
        seller_public_id: publicId('user', 2),
        seller_name: names.amina,
        seller_name_key: nameKeys.amina,
        amount_xaf: 245000,
        platform_fee_xaf: 7350,
        seller_net_xaf: 237650,
        status: 'paid',
        idempotency_key: 'seed-order-11',
        created_at: '2026-07-03T16:20:00Z',
      },
      {
        id: 12,
        public_id: publicId('order', 12),
        listing_id: 2,
        listing_public_id: publicId('listing', 2),
        title: titles.notes,
        title_key: titleKeys.notes,
        buyer_id: 7,
        buyer_public_id: publicId('user', 7),
        buyer_name: names.frank,
        buyer_name_key: nameKeys.frank,
        seller_id: 3,
        seller_public_id: publicId('user', 3),
        seller_name: names.brian,
        seller_name_key: nameKeys.brian,
        amount_xaf: 5000,
        platform_fee_xaf: 150,
        seller_net_xaf: 4850,
        status: 'paid',
        idempotency_key: 'seed-order-12',
        created_at: '2026-07-05T10:05:00Z',
      },
    ],
    reports: [
      {
        id: 21,
        public_id: publicId('report', 21),
        listing_id: 1,
        listing_public_id: publicId('listing', 1),
        listing_title: titles.laptop,
        listing_title_key: titleKeys.laptop,
        reporter_id: 6,
        reporter_public_id: publicId('user', 6),
        reason: t('mock.report.reason.payment'),
        reason_key: 'mock.report.reason.payment',
        status: 'open',
        created_at: '2026-07-06T12:00:00Z',
      },
      {
        id: 22,
        public_id: publicId('report', 22),
        listing_id: 4,
        listing_public_id: publicId('listing', 4),
        listing_title: titles.calculator,
        listing_title_key: titleKeys.calculator,
        reporter_id: 7,
        reporter_public_id: publicId('user', 7),
        reason: t('mock.report.reason.sold'),
        reason_key: 'mock.report.reason.sold',
        status: 'open',
        created_at: '2026-07-07T15:30:00Z',
      },
    ],
    comments: [
      {
        id: 31,
        public_id: publicId('comment', 31),
        listing_id: 1,
        listing_public_id: publicId('listing', 1),
        listing_title: titles.laptop,
        listing_title_key: titleKeys.laptop,
        user_id: 6,
        user_public_id: publicId('user', 6),
        author_name: names.esther,
        author_name_key: nameKeys.esther,
        body: t('mock.comment.question'),
        body_key: 'mock.comment.question',
        created_at: '2026-07-02T10:12:00Z',
      },
      {
        id: 32,
        public_id: publicId('comment', 32),
        listing_id: 1,
        listing_public_id: publicId('listing', 1),
        listing_title: titles.laptop,
        listing_title_key: titleKeys.laptop,
        user_id: 2,
        user_public_id: publicId('user', 2),
        author_name: names.amina,
        author_name_key: nameKeys.amina,
        body: t('mock.comment.answer', { percent: 86 }),
        body_key: 'mock.comment.answer',
        body_params: { percent: 86 },
        created_at: '2026-07-02T11:40:00Z',
      },
    ],
    wallets: [
      wallet(51, 2, names.amina, 'amina@campusmarket.test', 237650, '2026-01-02T00:00:00Z', nameKeys.amina),
      wallet(52, 3, names.brian, 'brian@campusmarket.test', 4850, '2026-01-03T00:00:00Z', nameKeys.brian),
      wallet(53, 4, names.claire, 'claire@campusmarket.test', 35000, '2026-01-04T00:00:00Z', nameKeys.claire),
      wallet(54, 5, names.diane, 'diane@campusmarket.test', 12000, '2026-01-05T00:00:00Z', nameKeys.diane),
    ],
    transactions: [
      {
        id: 61,
        public_id: publicId('transaction', 61),
        user_id: 6,
        user_public_id: publicId('user', 6),
        type: 'topup',
        amount_xaf: 250000,
        reference: 'seed-topup-61',
        status: 'completed',
        order_id: null,
        order_public_id: null,
        created_at: '2026-07-03T16:15:00Z',
      },
      {
        id: 62,
        public_id: publicId('transaction', 62),
        user_id: 6,
        user_public_id: publicId('user', 6),
        type: 'payment',
        amount_xaf: 245000,
        reference: 'seed-payment-62',
        status: 'completed',
        order_id: 11,
        order_public_id: publicId('order', 11),
        created_at: '2026-07-03T16:20:00Z',
      },
      {
        id: 63,
        public_id: publicId('transaction', 63),
        user_id: 2,
        user_public_id: publicId('user', 2),
        type: 'sale',
        amount_xaf: 237650,
        reference: 'seed-sale-63',
        status: 'completed',
        order_id: 11,
        order_public_id: publicId('order', 11),
        created_at: '2026-07-03T16:21:00Z',
      },
    ],
    idempotency_keys: [],
    audit_logs: [
      audit(71, t('mock.audit.action.userRegistered'), 'mock.audit.action.userRegistered', names.system, nameKeys.system, 'user', 6, '2026-02-12T08:00:00Z'),
      audit(72, t('mock.audit.action.listingPublished'), 'mock.audit.action.listingPublished', names.amina, nameKeys.amina, 'listing', 1, '2026-05-12T09:31:00Z'),
      audit(73, t('mock.audit.action.orderCreated'), 'mock.audit.action.orderCreated', names.esther, nameKeys.esther, 'order', 11, '2026-07-03T16:20:00Z'),
      audit(74, t('mock.audit.action.reportOpened'), 'mock.audit.action.reportOpened', names.esther, nameKeys.esther, 'report', 21, '2026-07-06T12:00:00Z'),
      audit(75, t('mock.audit.action.listingRemoved'), 'mock.audit.action.listingRemoved', names.admin, nameKeys.admin, 'listing', 4, '2026-07-08T09:00:00Z', {
        listing_public_id: publicId('listing', 4),
      }),
    ],
  }
}

function normalizeState(state) {
  const source = state && typeof state === 'object' ? state : {}
  const fallback = seed()
  const user = source.user || fallback.user
  const normalizedUser = user
    ? {
        ...user,
        public_id: user.public_id || publicId('user', user.id ?? 1),
      }
    : null

  const users = (source.users || fallback.users).map((item) => ({
    ...item,
    public_id: item.public_id || publicId('user', item.id),
  }))
  const usersById = new Map(users.map((item) => [Number(item.id), item]))
  const nameKeyFor = (id, fallback) => usersById.get(Number(id))?.name_key || fallback || ''

  const listings = (source.listings || fallback.listings).map((item) => ({
    ...item,
    public_id: item.public_id || publicId('listing', item.id),
    seller_public_id: item.seller_public_id || publicId('user', item.seller_id ?? 1),
  }))

  const orders = (source.orders || fallback.orders).map((item) => {
    const listing = listings.find((entry) => entry.id === item.listing_id)
    const buyerId = item.buyer_id ?? normalizedUser?.id ?? 1
    const sellerId = item.seller_id ?? listing?.seller_id ?? 1

    return {
      ...item,
      public_id: item.public_id || publicId('order', item.id),
      listing_public_id: item.listing_public_id || listing?.public_id || publicId('listing', item.listing_id),
      listing_title: item.listing_title || item.title || listing?.title || '',
      listing_title_key: item.listing_title_key || item.title_key || listing?.title_key || '',
      buyer_id: buyerId,
      buyer_public_id: item.buyer_public_id || publicId('user', buyerId),
      seller_id: sellerId,
      seller_public_id: item.seller_public_id || publicId('user', sellerId),
      buyer_name: item.buyer_name || usersById.get(buyerId)?.name || normalizedUser?.name || t('mock.name.member'),
      buyer_name_key: item.buyer_name_key || nameKeyFor(buyerId, normalizedUser?.name_key),
      seller_name: item.seller_name || listing?.seller_name || t('mock.name.member'),
      seller_name_key: item.seller_name_key || listing?.seller_name_key || nameKeyFor(sellerId),
    }
  })

  const comments = (source.comments || fallback.comments).map((item) => {
    const listing = listings.find((entry) => entry.id === item.listing_id)
    const authorId = item.user_id ?? normalizedUser?.id ?? 1
    const authorPublicId = item.user_public_id || listing?.seller_public_id || normalizedUser?.public_id || publicId('user', authorId)

    return {
      ...item,
      public_id: item.public_id || publicId('comment', item.id),
      listing_public_id: item.listing_public_id || listing?.public_id || publicId('listing', item.listing_id),
      listing_title: item.listing_title || listing?.title || '',
      listing_title_key: item.listing_title_key || listing?.title_key || '',
      user_id: authorId,
      user_public_id: authorPublicId,
      author_name: item.author_name || usersById.get(authorId)?.name || normalizedUser?.name || t('mock.name.member'),
      author_name_key: item.author_name_key || nameKeyFor(authorId, normalizedUser?.name_key),
    }
  })

  const transactions = (source.transactions || fallback.transactions).map((item) => {
    const ownerId = item.user_id ?? normalizedUser?.id ?? 1
    const order = orders.find((entry) => entry.id === item.order_id)

    return {
      ...item,
      public_id: item.public_id || publicId('transaction', item.id),
      user_id: ownerId,
      user_public_id: item.user_public_id || publicId('user', ownerId),
      user_name: item.user_name || usersById.get(ownerId)?.name || normalizedUser?.name || '',
      user_name_key: item.user_name_key || nameKeyFor(ownerId, normalizedUser?.name_key),
      order_public_id: item.order_public_id || order?.public_id || (item.order_id ? publicId('order', item.order_id) : null),
    }
  })

  const reports = (source.reports || fallback.reports).map((item) => {
    const listing = listings.find((entry) => entry.id === item.listing_id)

    return {
      ...item,
      public_id: item.public_id || publicId('report', item.id),
      listing_public_id: item.listing_public_id || listing?.public_id || publicId('listing', item.listing_id),
      listing_title: item.listing_title || listing?.title || '',
      listing_title_key: item.listing_title_key || listing?.title_key || '',
      reporter_public_id: item.reporter_public_id || publicId('user', item.reporter_id ?? 1),
      reporter_name: item.reporter_name || usersById.get(item.reporter_id)?.name || '',
      reporter_name_key: item.reporter_name_key || nameKeyFor(item.reporter_id),
      resolved_by_public_id: item.resolved_by_public_id || (item.resolved_by ? publicId('user', item.resolved_by) : null),
    }
  })

  const wallets = (source.wallets || fallback.wallets).map((item) => ({
    ...item,
    public_id: item.public_id || publicId('wallet', item.id),
    user_public_id: item.user_public_id || publicId('user', item.user_id ?? 1),
    user_name: item.user_name || usersById.get(item.user_id)?.name || '',
    user_name_key: item.user_name_key || nameKeyFor(item.user_id),
  }))

  const auditLogs = (source.audit_logs || fallback.audit_logs).map((item) => ({
    ...item,
    public_id: item.public_id || publicId('audit', item.id),
    actor_public_id: item.actor_public_id || publicId('user', item.actor_id ?? 1),
    actor_name: item.actor_name || usersById.get(item.actor_id)?.name || t('mock.name.admin'),
    actor_name_key: item.actor_name_key || nameKeyFor(item.actor_id, 'mock.name.admin'),
    target_public_id: item.target_public_id || (item.target_type ? publicId(item.target_type, item.target_id) : null),
  }))

  return {
    ...source,
    user: normalizedUser,
    users,
    wallet: source.wallet
      ? {
          ...source.wallet,
          public_id: source.wallet.public_id || publicId('wallet', 1),
          user_public_id: source.wallet.user_public_id || normalizedUser?.public_id || publicId('user', 1),
        }
      : fallback.wallet,
    listings,
    orders,
    reports,
    comments,
    wallets,
    transactions,
    idempotency_keys: source.idempotency_keys || fallback.idempotency_keys,
    audit_logs: auditLogs,
  }
}

export function readMock() {
  if (typeof localStorage === 'undefined') return canonicalizeState(normalizeState(null))

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const initial = canonicalizeState(normalizeState(raw ? JSON.parse(raw) : null))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
    return initial
  } catch {
    const initial = canonicalizeState(normalizeState(null))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
    return initial
  }
}

export function writeMock(state) {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEY, JSON.stringify(canonicalizeState(normalizeState(state))))
}

export function resetMock() {
  if (typeof localStorage === 'undefined') return
  localStorage.removeItem(STORAGE_KEY)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(canonicalizeState(normalizeState(null))))
}

export function makePublicId() {
  return makeId()
}

export function nextNumericId(rows) {
  return (rows || []).reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1
}
