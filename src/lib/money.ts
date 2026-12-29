import type { Currency } from './types'

export type Locale = 'ar' | 'en'

const CURRENCY_SYMBOLS: Record<Currency, Record<Locale, string>> = {
  SAR: { ar: 'ر.س', en: 'SAR' },
  EGP: { ar: 'ج.م', en: 'EGP' },
  USD: { ar: 'US$', en: 'USD' },
}

const LOCALE_TAGS: Record<Locale, string> = { ar: 'ar-EG', en: 'en-US' }

/** Round half-up (away from zero) on a single value. */
export function roundHalfUp(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.sign(value) * Math.round(Math.abs(value))
}

const ARABIC_INDIC = /[\u0660-\u0669]/g
const EXTENDED_ARABIC = /[\u06F0-\u06F9]/g

/** Convert Arabic-Indic / extended Arabic-Indic digits to ASCII 0-9. */
export function normalizeDigits(input: string): string {
  return input
    .replace(ARABIC_INDIC, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(EXTENDED_ARABIC, (d) => String(d.charCodeAt(0) - 0x06f0))
}

/**
 * Format integer MINOR units as a localized currency string.
 * Digits never leave minor-unit precision (integer part built by hand).
 */
export function formatMoney(amountMinor: number, currency: Currency, locale: Locale = 'ar'): string {
  const negative = amountMinor < 0
  const abs = Math.abs(Math.trunc(amountMinor))
  const major = Math.floor(abs / 100)
  const fraction = String(abs % 100).padStart(2, '0')
  const nf = new Intl.NumberFormat(LOCALE_TAGS[locale], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  const number = nf.format(Number(`${major}.${fraction}`))
  const symbol = CURRENCY_SYMBOLS[currency][locale]
  return `${negative ? '-' : ''}${number} ${symbol}`
}

/**
 * Parse a human-entered amount (any locale digits, currency symbols, grouping
 * separators) into integer MINOR units. Rounding happens only here (half-up).
 */
export function parseMoney(input: string, _currency?: Currency): number {
  if (typeof input !== 'string') return 0
  const normalized = normalizeDigits(input).replace(/[^\d.-]/g, '')
  if (normalized === '' || normalized === '-' || normalized === '.' || normalized === '-.') {
    return 0
  }
  const value = Number(normalized)
  if (!Number.isFinite(value)) return 0
  return roundHalfUp(value * 100)
}
