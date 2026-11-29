import { getLocale } from '../i18n/LocaleContext'

export function formatMoney(value) {
  const locale = getLocale() === 'fr' ? 'fr-CM' : 'en-CM'
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(Number(value) || 0)} FCFA`
}

export function formatDate(value) {
  if (!value) return '—'
  const locale = getLocale() === 'fr' ? 'fr-CM' : 'en-GB'
  return new Intl.DateTimeFormat(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export function initials(name) {
  return String(name || '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}
