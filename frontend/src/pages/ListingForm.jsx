import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Save, X } from 'lucide-react'
import Field from '../components/Field'
import ListingVisual from '../components/ListingVisual'
import StatePanel from '../components/StatePanel'
import { useAuth } from '../context/AuthContext'
import { createListing, getListing, updateListing } from '../lib/api'
import { mockCategories } from '../lib/mockData'
import { displayValue, t, useLocaleRefresh } from '../i18n/LocaleContext'

const categoryKeys = {
  books: 'listings.category.books',
  electronics: 'listings.category.electronics',
  furniture: 'listings.category.furniture',
  clothing: 'listings.category.clothing',
  services: 'listings.category.services',
  other: 'listings.category.other',
}

const conditionOptions = [
  { value: 'new', key: 'listings.condition.new' },
  { value: 'like_new', key: 'listings.condition.likeNew' },
  { value: 'good', key: 'listings.condition.good' },
  { value: 'fair', key: 'listings.condition.fair' },
]

function categoryLabel(value) {
  const key = categoryKeys[String(value ?? '').toLowerCase()]
  return key ? t(key) : value
}

const emptyForm = {
  title: '',
  description: '',
  price_xaf: '',
  category: 'books',
  condition: 'good',
  quantity: '1',
}

export default function ListingForm() {
  useLocaleRefresh()
  const { id } = useParams()
  const navigate = useNavigate()
  const { notify } = useAuth()
  const [form, setForm] = useState(emptyForm)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [state, setState] = useState(id ? 'loading' : 'ready')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!id) return undefined
    let active = true
    getListing(id)
      .then((result) => {
        if (!active) return
        const listing = result.data
        setForm({
          title: displayValue(listing, 'title', 'title_key') || '',
          titleKey: listing.title_key || '',
          description: displayValue(listing, 'description', 'description_key') || '',
          descriptionKey: listing.description_key || '',
          descriptionParams: listing.description_params || null,
          price_xaf: String(listing.price_xaf || ''),
          category: listing.category || 'books',
          condition: listing.condition || 'good',
          quantity: String(listing.quantity ?? 1),
        })
        setPreview(listing.image_url || '')
        setState('ready')
      })
      .catch(() => active && setState('error'))
    return () => {
      active = false
    }
  }, [id])

  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview])

  function update(key, value) {
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === 'title' ? { titleKey: '' } : {}),
      ...(key === 'description' ? { descriptionKey: '', descriptionParams: null } : {}),
    }))
    setErrors((current) => ({ ...current, [key]: undefined }))
  }

  function chooseFile(event) {
    const next = event.target.files?.[0]
    if (!next) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(next.type)) {
      notify(t('listings.form.imageType'), 'error')
      return
    }
    if (next.size > 2 * 1024 * 1024) {
      notify(t('listings.form.imageSize'), 'error')
      return
    }

    setFile(next)
    setPreview(URL.createObjectURL(next))
  }

  const titleValue = form.titleKey ? t(form.titleKey, { fallback: form.title }) : form.title
  const descriptionValue = form.descriptionKey
    ? t(form.descriptionKey, { ...(form.descriptionParams || {}), fallback: form.description })
    : form.description

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})

    const data = new FormData()
    const payload = { ...form, title: titleValue, description: descriptionValue }
    Object.entries(payload)
      .filter(([key]) => !['titleKey', 'descriptionKey', 'descriptionParams'].includes(key))
      .forEach(([key, value]) => data.append(key, value))
    data.append('title_key', form.titleKey || '')
    data.append('description_key', form.descriptionKey || '')
    data.append('description_params', JSON.stringify(form.descriptionParams || {}))
    if (file) data.append('image', file)

    try {
      const result = id ? await updateListing(id, data) : await createListing(data)
      notify(id ? t('listings.form.updated') : t('listings.form.created'))
      navigate(`/listings/${result.data.public_id}`)
    } catch (error) {
      setErrors(error.errors || {})
      notify(error.message || t('listings.form.saveError'), 'error')
    } finally {
      setBusy(false)
    }
  }

  if (state === 'loading') {
    return <StatePanel variant="loading" />
  }

  if (state === 'error') {
    return (
      <StatePanel
        variant="error"
        title={t('listings.notFound')}
        message={t('listings.form.notFoundMessage')}
        onRetry={() => navigate('/')}
      />
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {t('listings.backToBoard')}
      </Link>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-amber">
          {id ? t('listings.editNotice') : t('listings.form.newNotice')}
        </p>
        <h1 className="mt-2 text-3xl font-bold">
          {id ? t('listings.form.updateTitle') : t('listings.form.newTitle')}
        </h1>
        <p className="mt-2 text-sm text-ink/65">{t('listings.form.intro')}</p>
      </div>

      <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1fr_0.85fr]">
        <section className="slip space-y-4 p-6">
          <Field label={t('listings.form.title')} name="title" error={errors.title?.[0]}>
            <input id="title" name="title" className="field" value={titleValue} onChange={(event) => update('title', event.target.value)} maxLength={140} required />
          </Field>

          <Field
            label={t('listings.form.description')}
            name="description"
            error={errors.description?.[0]}
            hint={t('listings.form.descriptionHint')}
          >
            <textarea id="description" name="description" className="field min-h-32 resize-y" value={descriptionValue} onChange={(event) => update('description', event.target.value)} maxLength={2000} required />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('listings.form.price')} name="price_xaf" error={errors.price_xaf?.[0]}>
              <input id="price_xaf" name="price_xaf" type="number" inputMode="numeric" min="100" step="100" className="field font-mono tabular" value={form.price_xaf} onChange={(event) => update('price_xaf', event.target.value)} required />
            </Field>

            <Field label={t('listings.form.category')} name="category" error={errors.category?.[0]}>
              <select id="category" name="category" className="field" value={form.category} onChange={(event) => update('category', event.target.value)}>
                {mockCategories().map((item) => (
                  <option key={item} value={item}>
                    {categoryLabel(item)}
                  </option>
                ))}
              </select>
            </Field>

            <Field label={t('listings.form.condition')} name="condition" error={errors.condition?.[0]}>
              <select id="condition" name="condition" className="field" value={form.condition} onChange={(event) => update('condition', event.target.value)}>
                {conditionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {t(option.key)}
                  </option>
                ))}
              </select>
            </Field>

            <Field
              label={t('listings.form.quantity')}
              name="quantity"
              error={errors.quantity?.[0]}
              hint={t('listings.form.quantityHint')}
            >
              <input id="quantity" name="quantity" type="number" inputMode="numeric" min="0" max="10000" step="1" className="field font-mono tabular" value={form.quantity} onChange={(event) => update('quantity', event.target.value)} required />
            </Field>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="submit" className="btn btn-amber" disabled={busy}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {busy
                ? t('listings.saving')
                : id
                  ? t('listings.form.saveChanges')
                  : t('listings.form.pinNotice')}
            </button>
            <Link to="/" className="btn border border-ink/15">
              {t('listings.cancel')}
            </Link>
          </div>
        </section>

        <section className="slip space-y-4 p-6">
          <h2 className="text-lg font-bold">{t('listings.form.photoTitle')}</h2>
          <div className="aspect-[4/3] overflow-hidden rounded-xl border border-ink/10">
            <ListingVisual
              art={preview ? undefined : 'bag'}
              imageUrl={preview}
              title={titleValue || t('listings.form.yourListing')}
            />
          </div>
          <label htmlFor="image" className="btn btn-primary w-full cursor-pointer">
            <ImagePlus className="h-4 w-4" aria-hidden="true" />
            {preview ? t('listings.form.changePhoto') : t('listings.form.choosePhoto')}
          </label>
          <input
            id="image"
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={chooseFile}
          />
          {preview && (
            <button
              type="button"
              className="inline-flex items-center gap-1 text-xs font-bold text-alert"
              onClick={() => {
                setFile(null)
                setPreview('')
              }}
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              {t('listings.form.removePhoto')}
            </button>
          )}
          <p className="text-xs leading-relaxed text-ink/55">{t('listings.form.photoHint')}</p>
        </section>
      </form>
    </div>
  )
}
