import { useEffect, useRef } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LocaleProvider, t, translate, useI18n, useLocaleRefresh } from './LocaleContext'

function Probe() {
  const { locale, t, toggleLocale } = useI18n()
  return <button onClick={toggleLocale}>{`${locale}:${t('shell.nav.board')}`}</button>
}

describe('LocaleProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('campusmarket:locale', 'en')
  })

  afterEach(() => {
    cleanup()
    localStorage.clear()
  })

  it('switches language, updates html lang, and persists preference', () => {
    render(
      <LocaleProvider>
        <Probe />
      </LocaleProvider>,
    )

    expect(screen.getByRole('button', { name: 'en:Board' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'en:Board' }))

    expect(screen.getByRole('button', { name: 'fr:Accueil' })).toBeTruthy()
    expect(document.documentElement.lang).toBe('fr')
    expect(localStorage.getItem('campusmarket:locale')).toBe('fr')
  })

  it('interpolates and pluralizes translated strings', () => {
    expect(translate('fr', 'shell.walletBalance', { amount: '5 000 FCFA' })).toBe(
      'Solde du portefeuille 5 000 FCFA',
    )
    expect(translate('fr', 'shell.listing.reports', { count: 1 })).toBe('1 signalement')
    expect(translate('fr', 'shell.listing.reports', { count: 3 })).toBe('3 signalements')
  })

  it('refreshes module-level t consumers without remounting', () => {
    let mounts = 0

    function StaticProbe() {
      useLocaleRefresh()
      const nodeRef = useRef(null)
      useEffect(() => {
        mounts += 1
      }, [])
      return (
        <output ref={nodeRef}>
          {t('shell.nav.board')}
        </output>
      )
    }

    render(
      <LocaleProvider>
        <Probe />
        <StaticProbe />
      </LocaleProvider>,
    )

    const initialNode = screen.getByRole('status')
    expect(initialNode.textContent).toBe('Board')

    fireEvent.click(screen.getByRole('button', { name: 'en:Board' }))

    expect(screen.getByRole('status')).toBe(initialNode)
    expect(screen.getByRole('status').textContent).toBe('Accueil')
    expect(mounts).toBe(1)
  })
})
