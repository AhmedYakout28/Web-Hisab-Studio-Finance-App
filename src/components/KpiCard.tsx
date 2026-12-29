import { formatMoney, type Locale } from '../lib/money'
import type { Currency } from '../lib/types'

export interface KpiCardProps {
  label: string
  amountMinor: number
  currency: Currency
  locale: Locale
  ariaLabel?: string
}

export function KpiCard({
  label,
  amountMinor,
  currency,
  locale,
  ariaLabel,
}: KpiCardProps): JSX.Element {
  return (
    <article
      aria-label={ariaLabel ?? label}
      className="rounded-lg border border-border bg-surface-2 p-4"
    >
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-2 text-2xl font-bold text-ink">
        <span className="bidi-isolate">{formatMoney(amountMinor, currency, locale)}</span>
      </p>
    </article>
  )
}
