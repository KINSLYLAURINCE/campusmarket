import { describe, expect, it } from 'vitest'
import { dictionaries } from './dictionaries'

function flatten(value, prefix = '', result = {}) {
  Object.entries(value).forEach(([key, entry]) => {
    const path = prefix ? `${prefix}.${key}` : key
    if (entry && typeof entry === 'object') {
      flatten(entry, path, result)
      return
    }
    result[path] = String(entry)
  })
  return result
}

function placeholders(text) {
  return [...text.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()
}

const english = flatten(dictionaries.en)
const french = flatten(dictionaries.fr)

describe('locale dictionaries', () => {
  it('ships the same keys in English and French', () => {
    expect(Object.keys(french).sort()).toEqual(Object.keys(english).sort())
  })

  it('keeps interpolation placeholders aligned', () => {
    Object.keys(english).forEach((key) => {
      expect(placeholders(french[key]), key).toEqual(placeholders(english[key]))
    })
  })

  it('keeps every value translatable', () => {
    Object.keys(english).forEach((key) => {
      expect(french[key].length, key).toBeGreaterThan(0)
    })
  })
})
