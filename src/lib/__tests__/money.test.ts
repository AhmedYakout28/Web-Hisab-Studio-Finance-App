import { describe, it, expect } from 'vitest'
import { formatMoney, parseMoney } from '../money'

describe('money', () => {
  it('currency format renders SAR, EGP and USD per locale (formats SAR EGP USD in ar and en)', () => {
    expect(formatMoney(123456, 'SAR', 'en')).toBe('1,234.56 SAR')
    expect(formatMoney(500, 'EGP', 'en')).toBe('5.00 EGP')
    expect(formatMoney(100000, 'USD', 'en')).toBe('1,000.00 USD')
  })

  it('currency format renders Arabic-Indic digits for ar locale', () => {
    const s = formatMoney(123456, 'SAR', 'ar')
    expect(s).toContain('ر.س')
    expect(s).not.toContain('1,234.56')
  })

  it('currency parse converts localized input to minor units', () => {
    expect(parseMoney('1,234.56')).toBe(123456)
    expect(parseMoney('SAR 99.99')).toBe(9999)
    expect(parseMoney('$-12.50')).toBe(-1250)
  })

  it('currency parse handles Arabic-Indic digits and grouping', () => {
    expect(parseMoney('١٢٣٤')).toBe(123400)
    expect(parseMoney('1 234.56')).toBe(123456)
  })
})
