import { describe, it, expect } from 'vitest'
import { matchKey, hasSize, snapToExisting, promptCanonicals } from './matchKey.js'

describe('matchKey', () => {
  it('ignores case, word order, punctuation and unit spelling', () => {
    expect(matchKey('Philadelphia Cream Cheese', '3lbs')).toBe(matchKey('Cream Cheese Philadelphia 3lb'))
    expect(matchKey('Cardinal Evaporated Milk', '377gr')).toBe(matchKey('Cardinal Evaporated Milk', '377g'))
    expect(matchKey('Tide Simply', '34 oz')).toBe(matchKey('tide simply', '34oz'))
  })
  it('keeps different sizes and words apart', () => {
    expect(matchKey('Tide Simply', '34oz')).not.toBe(matchKey('Tide Simply', '84oz'))
    expect(matchKey('Tide Simply Refresh', '84oz')).not.toBe(matchKey('Tide Simply Daybreak', '84oz'))
  })
  it('spells out BWA short words', () => {
    expect(matchKey('Voortman Oatmeal Raisin Ckie', '8oz')).toBe(matchKey('Voortman Oatmeal Raisin Cookie', '8oz'))
  })
  it('knows when a size is present', () => {
    expect(hasSize(matchKey('Frozen Salmon Fillet'))).toBe(false)
    expect(hasSize(matchKey('Vitamalt', '12oz'))).toBe(true)
  })
})

describe('snapToExisting', () => {
  const items = [
    { canonical: 'philadelphia cream cheese 3lbs', display: 'Philadelphia Cream Cheese', size: '3lbs' },
    { canonical: 'frozen salmon fillet', display: 'Frozen Salmon Fillet', size: '' },
  ]
  it('reuses the existing item on an exact match', () => {
    const out = snapToExisting([['cream cheese philly 3lb', 'Cream Cheese Philadelphia', '3 lb', 9.99]], items)
    expect(out[0][0]).toBe('philadelphia cream cheese 3lbs')
    expect(out[0][3]).toBe(9.99)
  })
  it('leaves rows without a size or match alone', () => {
    const rows = [['salmon', 'Frozen Salmon Fillet', '', 5], ['x', 'Something Else', '2lb', 1]]
    expect(snapToExisting(rows, items)).toEqual(rows)
  })
  it('never matches generic items', () => {
    const generic = [{ canonical: 'generic bleach 1gal', display: 'Generic Bleach', size: '1gal' }]
    expect(snapToExisting([['g', 'Generic Bleach', '1 gal', 3]], generic)[0][0]).toBe('g')
  })
  it('matches nothing when two existing items share a key', () => {
    const twins = [...items, { canonical: 'cream cheese philadelphia 3lb', display: 'Cream Cheese Philadelphia', size: '3lb' }]
    const rows = [['new', 'Philadelphia Cream Cheese', '3 lbs', 9]]
    expect(snapToExisting(rows, twins)[0][0]).toBe('new')
  })
})

describe('promptCanonicals', () => {
  it('keeps flyer items, newest first, and leaves out price lists', () => {
    const items = [
      { canonical: 'old', history: [{ date: '2025-01-01', endDate: '2025-01-07' }] },
      { canonical: 'bwa', history: [{ date: '2026-12-14', endDate: null }] },
      { canonical: 'new', history: [{ date: '2026-12-01', endDate: '2026-12-07' }] },
    ]
    expect(promptCanonicals(items)).toEqual(['new', 'old'])
    expect(promptCanonicals(items, 1)).toEqual(['new'])
  })
})
