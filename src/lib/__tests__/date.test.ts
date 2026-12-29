import { describe, it, expect } from 'vitest'
import { monthKey, isSameMonth } from '../date'

describe('date', () => {
  it('month key groups dates by year and month', () => {
    expect(monthKey('2026-03-15')).toBe('2026-03')
    expect(monthKey('2026-04-01')).toBe('2026-04')
    expect(monthKey(new Date('2026-12-31T00:00:00Z'))).toBe('2026-12')
  })

  it('month key returns empty string for invalid dates', () => {
    expect(monthKey('not a date')).toBe('')
    expect(monthKey(new Date('nope'))).toBe('')
  })

  it('isSameMonth compares year and month only', () => {
    expect(isSameMonth('2026-03-01', '2026-03-31')).toBe(true)
    expect(isSameMonth('2026-03-01', '2026-04-01')).toBe(false)
  })
})
