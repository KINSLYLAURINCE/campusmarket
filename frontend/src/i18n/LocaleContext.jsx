import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react'
import { dictionaries } from './dictionaries'

const STORAGE_KEY = 'campusmarket:locale'
const listeners = new Set()
let activeLocale = 'en'

function notifyLocaleChange() {
  listeners.forEach((listener) => listener())
}

function initialLocale() {
  if (typeof window === 'undefined') return 'en'
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'fr' || stored === 'en') return stored
  return String(window.navigator.language || '').toLowerCase().startsWith('fr') ? 'fr' : 'en'
}

function lookup(locale, key) {
  return String(key)
    .split('.')
    .reduce((value, part) => (value && typeof value === 'object' ? value[part] : undefined), dictionaries[locale])
}

function resolveChoice(value, params) {
  if (!value || typeof value !== 'object') return value
  const count = Number(params?.count ?? 1)
  if (count === 1) return value.one ?? value.other ?? ''
  return value.other ?? value.one ?? ''
}

function interpolate(text, params) {
  return String(text ?? '').replace(/\{\{(\w+)\}\}/g, (_, name) => String(params?.[name] ?? ''))
}

export function translate(locale, key, params) {
  const value = lookup(locale, key) ?? lookup('en', key) ?? params?.fallback ?? key
  return interpolate(resolveChoice(value, params), params)
}

const I18nContext = createContext(null)

export function LocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(initialLocale)

  useEffect(() => {
    activeLocale = locale
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(STORAGE_KEY, locale)
      document.documentElement.lang = locale
    }
    notifyLocaleChange()
  }, [locale])

  const setLocale = useCallback((next) => {
    setLocaleState(next === 'fr' ? 'fr' : 'en')
  }, [])

  const toggleLocale = useCallback(() => {
    setLocaleState((current) => (current === 'en' ? 'fr' : 'en'))
  }, [])

  const t = useCallback((key, params) => translate(locale, key, params), [locale])

  const value = useMemo(
    () => ({ locale, setLocale, toggleLocale, t }),
    [locale, setLocale, toggleLocale, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useLocaleRefresh() {
  const [, force] = useReducer((value) => value + 1, 0)

  useEffect(() => {
    const listener = () => force()
    listeners.add(listener)
    return () => listeners.delete(listener)
  }, [])
}

export function displayValue(row, field, keyField, paramsField) {
  const key = row?.[keyField]
  if (!key) return row?.[field]

  const params = paramsField ? row?.[paramsField] : undefined
  return t(key, { ...(params || {}), fallback: row?.[field] })
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (context) return context
  return {
    locale: activeLocale,
    setLocale: (next) => {
      activeLocale = next === 'fr' ? 'fr' : 'en'
    },
    toggleLocale: () => {
      activeLocale = activeLocale === 'en' ? 'fr' : 'en'
    },
    t: (key, params) => translate(activeLocale, key, params),
  }
}

export function t(key, params) {
  return translate(getLocale(), key, params)
}

export function getLocale() {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'fr' || stored === 'en') return stored
  }
  return activeLocale
}
