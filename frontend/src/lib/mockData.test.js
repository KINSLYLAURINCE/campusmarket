import { beforeEach, describe, expect, it } from 'vitest'
import { displayValue } from '../i18n/LocaleContext'
import { readMock, writeMock } from './mockData'

describe('mock locale state', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('campusmarket:locale', 'en')
  })

  it('keeps demo state canonical and translates display values on demand', () => {
    const english = readMock()
    const englishDescription = displayValue(english.listings[0], 'description', 'description_key')

    writeMock({
      ...english,
      listings: [{ ...english.listings[0], price_xaf: 999001 }, ...english.listings.slice(1)],
      wallet: { ...english.wallet, balance_xaf: 777 },
    })

    localStorage.setItem('campusmarket:locale', 'fr')

    const french = readMock()

    expect(displayValue(french.listings[0], 'description', 'description_key')).not.toBe(englishDescription)
    expect(french.listings[0].description).toBe(english.listings[0].description)
    expect(french.listings[0].category).toBe('electronics')
    expect(french.listings[0].condition).toBe('like_new')
    expect(french.listings[0].status).toBe('active')
    expect(french.listings[0].price_xaf).toBe(999001)
    expect(french.wallet.balance_xaf).toBe(777)
    expect(french.listings.length).toBe(english.listings.length)

    const persisted = JSON.parse(localStorage.getItem('campusmarket:mock:v3'))
    expect(persisted.listings[0].category).toBe('electronics')
    expect(persisted.listings[0].condition).toBe('like_new')
  })
})
