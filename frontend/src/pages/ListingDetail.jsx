import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  Flag,
  MessageSquare,
  Pencil,
  ShieldAlert,
  Trash2,
  Wallet,
} from 'lucide-react'
import ListingVisual from '../components/ListingVisual'
import Modal from '../components/Modal'
import { Reveal } from '../components/motion/Reveal'
import StatePanel from '../components/StatePanel'
import Field from '../components/Field'
import { useAuth } from '../context/AuthContext'
import {
  addComment,
  createIdempotencyKey,
  createOrder,
  deleteListing,
  getListing,
  listComments,
  moderateListing,
  payOrder,
  reportListing,
} from '../lib/api'
import { formatDate, formatMoney } from '../lib/format'
import { displayValue, t, useLocaleRefresh } from '../i18n/LocaleContext'

const categoryKeys = {
  books: 'listings.category.books',
  electronics: 'listings.category.electronics',
  furniture: 'listings.category.furniture',
  clothing: 'listings.category.clothing',
  services: 'listings.category.services',
  other: 'listings.category.other',
}

const conditionKeys = {
  new: 'listings.condition.new',
  'like new': 'listings.condition.likeNew',
  like_new: 'listings.condition.likeNew',
  good: 'listings.condition.good',
  fair: 'listings.condition.fair',
}

function categoryLabel(value) {
  const key = categoryKeys[String(value ?? '').toLowerCase()]
  return key ? t(key) : value
}

function conditionLabel(value) {
  const key = conditionKeys[String(value ?? '').toLowerCase()]
  return key ? t(key) : value
}

export default function ListingDetail() {
  useLocaleRefresh()
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, isAdmin, isMember, refresh, notify } = useAuth()
  const [listing, setListing] = useState(null)
  const [comments, setComments] = useState([])
  const [state, setState] = useState('loading')
  const [commentBody, setCommentBody] = useState('')
  const [commentError, setCommentError] = useState('')
  const [busy, setBusy] = useState(false)
  const [purchaseQuantity, setPurchaseQuantity] = useState(1)
  const [buyOpen, setBuyOpen] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [keys, setKeys] = useState({ order: '', payment: '' })

  const load = useCallback(async () => {
    try {
      const [detail, thread] = await Promise.all([getListing(id), listComments(id)])
      setListing(detail.data)
      setComments(thread.data || [])
      setState('ready')
    } catch {
      setState('error')
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  const isOwner = listing && user && listing.seller_public_id === user.public_id
  const available = listing ? Math.max(0, Number(listing.quantity ?? 1)) : 0
  const soldOut = Boolean(listing && (listing.status === 'sold' || available === 0))
  const orderQuantity = Math.max(1, Number(purchaseQuantity) || 1)
  const orderTotal = listing ? formatMoney(listing.price_xaf * orderQuantity) : ''

  function openBuy() {
    setKeys({ order: createIdempotencyKey(), payment: createIdempotencyKey() })
    setBuyOpen(true)
  }

  async function confirmBuy() {
    const quantity = Number(purchaseQuantity)

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > available) {
      notify(t('listings.detail.quantityError', { count: available }), 'error')
      return
    }

    setBusy(true)
    try {
      const order = await createOrder(listing.public_id, keys.order, quantity)
      await payOrder(order.data.public_id, keys.payment)
      await refresh()
      notify(t('listings.detail.paid'))
      setBuyOpen(false)
      navigate('/orders')
    } catch (error) {
      notify(error.message || t('listings.detail.paymentError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  async function submitComment(event) {
    event.preventDefault()
    if (!commentBody.trim()) {
      setCommentError(t('listings.detail.commentRequired'))
      return
    }
    setCommentError('')
    try {
      const result = await addComment(id, commentBody.trim())
      setComments((current) => [...current, result.data])
      setCommentBody('')
      notify(t('listings.detail.commentPosted'))
    } catch (error) {
      notify(error.message || t('listings.detail.commentError'), 'error')
    }
  }

  async function handleReport() {
    try {
      await reportListing(id)
      notify(t('listings.detail.reportThanks'), 'info')
    } catch (error) {
      notify(error.message || t('listings.detail.reportError'), 'error')
    }
  }

  async function handleRemove() {
    setBusy(true)
    try {
      if (isAdmin) await moderateListing(id)
      else await deleteListing(id)
      notify(t('listings.detail.removed'))
      navigate('/')
    } catch (error) {
      notify(error.message || t('listings.detail.removeError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (state === 'loading') {
    return (
      <div className="mx-auto max-w-4xl pt-16 sm:pt-20">
        <StatePanel variant="loading" />
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className="pt-16 sm:pt-20">
        <StatePanel
          variant="error"
          title={t('listings.notFound')}
          message={t('listings.detail.loadError')}
          onRetry={() => {
            setState('loading')
            load()
          }}
        />
      </div>
    )
  }

  const title = displayValue(listing, 'title', 'title_key')
  const description = displayValue(listing, 'description', 'description_key')
  const sellerName = displayValue(listing, 'seller_name', 'seller_name_key')

  return (
    <div className="space-y-6 pt-16 sm:pt-20">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-chalk/70 transition-colors hover:text-amber">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('listings.backToBoard')}
      </Link>

      <Reveal zoom>
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        <section className="slip overflow-hidden bg-paper">
          <div className="aspect-[4/3] sm:aspect-[3/2] lg:aspect-auto lg:h-full lg:min-h-[420px]">
            <ListingVisual art={listing.art} imageUrl={listing.image_url} title={title} />
          </div>
        </section>

        <section className="slip flex flex-col gap-5 p-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="price-tag text-base">{formatMoney(listing.price_xaf)}</span>
            <span className="rounded-full bg-blue/10 px-3 py-1 text-xs font-bold text-blue">
              {categoryLabel(listing.category)}
            </span>
            <span className="rounded-full bg-ink/5 px-3 py-1 text-xs font-bold text-ink/70">
              {conditionLabel(listing.condition)}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                soldOut ? 'bg-alert/10 text-alert' : 'bg-blue/10 text-blue'
              }`}
            >
              {soldOut ? t('listings.soldOut') : t('listings.available', { count: available })}
            </span>
          </div>

          <h1 className="text-2xl font-bold leading-tight sm:text-3xl">{title}</h1>
          <p className="text-sm leading-relaxed text-ink/70">{description}</p>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-paper px-4 py-3">
            <div>
              <p className="text-xs uppercase tracking-[0.14em] text-ink/50">{t('listings.detail.pinnedBy')}</p>
              <p className="flex items-center gap-1.5 font-bold">
                {sellerName}
                {listing.verified && (
                  <BadgeCheck className="h-4 w-4 text-blue" aria-label={t('listings.detail.verifiedSeller')} />
                )}
              </p>
            </div>
            <span className="font-mono text-xs text-ink/50">{formatDate(listing.created_at)}</span>
          </div>

          {isMember && !isAdmin && !isOwner && !soldOut && (
            <Field
              label={t('listings.quantity')}
              name="quantity"
              hint={t('listings.available', { count: available })}
            >
              <input
                id="quantity"
                name="quantity"
                type="number"
                inputMode="numeric"
                min="1"
                max={available}
                step="1"
                className="field w-28 font-mono tabular"
                value={purchaseQuantity}
                onChange={(event) => setPurchaseQuantity(event.target.value)}
              />
            </Field>
          )}

          <div className="mt-auto flex flex-wrap gap-3">
            {isOwner ? (
              <>
                <Link to={`/sell/${listing.public_id}`} className="btn btn-primary flex-1">
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  {t('listings.editNotice')}
                </Link>
                <button type="button" className="btn border border-alert/40 text-alert" onClick={() => setRemoveOpen(true)}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  {t('listings.remove')}
                </button>
              </>
            ) : isAdmin ? (
              <button type="button" className="btn bg-alert text-white" onClick={() => setRemoveOpen(true)}>
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                {t('listings.detail.removeAsModerator')}
              </button>
            ) : isMember && soldOut ? (
              <button type="button" className="btn border border-ink/15 flex-1" disabled>
                {t('listings.detail.notAvailable')}
              </button>
            ) : isMember ? (
              <button type="button" className="btn btn-amber flex-1" onClick={openBuy}>
                <Wallet className="h-4 w-4" aria-hidden="true" />
                {t('listings.detail.payFromWallet')}
              </button>
            ) : (
              <Link to="/login" className="btn btn-primary flex-1">
                {t('listings.detail.signInToBuy')}
              </Link>
            )}
            {!isOwner && (
              <button
                type="button"
                className="btn border border-ink/15 px-3"
                onClick={handleReport}
                aria-label={t('listings.detail.reportAria')}
              >
                <Flag className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </section>
      </div>
      </Reveal>

      <Reveal zoom>
      <section className="slip p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <MessageSquare className="h-5 w-5 text-blue" aria-hidden="true" />
          {t('listings.detail.conversation')}
        </h2>
        <div className="mt-5 space-y-3">
          {comments.length === 0 ? (
            <p className="text-sm text-ink/60">{t('listings.detail.noQuestions')}</p>
          ) : (
            comments.map((comment) => (
              <article key={comment.id} className="rounded-xl border border-ink/10 bg-paper px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-bold">
                    {displayValue(comment, 'author_name', 'author_name_key', 'author_name_params') || comment.author}
                  </p>
                  <span className="font-mono text-[11px] text-ink/50">{formatDate(comment.created_at)}</span>
                </div>
                <p className="mt-1 text-sm text-ink/75">
                  {displayValue(comment, 'body', 'body_key', 'body_params')}
                </p>
              </article>
            ))
          )}
        </div>

        {isMember && (
          <form onSubmit={submitComment} className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Field
                label={t('listings.detail.askQuestion')}
                name="comment"
                value={commentBody}
                error={commentError}
                onChange={(event) => {
                  setCommentBody(event.target.value)
                  setCommentError('')
                }}
                placeholder={t('listings.detail.questionPlaceholder')}
              />
            </div>
            <button type="submit" className="btn btn-primary">
              {t('listings.detail.postComment')}
            </button>
          </form>
        )}
      </section>
      </Reveal>

      <Modal
        open={buyOpen}
        title={t('listings.detail.payModalTitle')}
        description={t('listings.detail.payDescription', { total: orderTotal, count: orderQuantity })}
        onClose={() => !busy && setBuyOpen(false)}
        footer={
          <>
            <button type="button" className="btn border border-ink/15" onClick={() => setBuyOpen(false)} disabled={busy}>
              {t('listings.cancel')}
            </button>
            <button type="button" className="btn btn-amber" onClick={confirmBuy} disabled={busy}>
              {busy ? t('listings.processing') : t('listings.detail.payAmount', { total: orderTotal })}
            </button>
          </>
        }
      />

      <Modal
        open={removeOpen}
        title={t('listings.removeTitle')}
        description={t('listings.detail.removeDescription')}
        onClose={() => !busy && setRemoveOpen(false)}
        footer={
          <>
            <button type="button" className="btn border border-ink/15" onClick={() => setRemoveOpen(false)} disabled={busy}>
              {t('listings.keep')}
            </button>
            <button type="button" className="btn bg-alert text-white" onClick={handleRemove} disabled={busy}>
              {busy ? t('listings.removing') : t('listings.removeNotice')}
            </button>
          </>
        }
      />
    </div>
  )
}
