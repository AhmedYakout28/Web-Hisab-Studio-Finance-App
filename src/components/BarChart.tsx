import { useI18n } from '../i18n'
import { formatMoney } from '../lib/money'
import type { Currency } from '../lib/types'

export interface BarChartProps {
  months: string[]
  income: number[]
  expenses: number[]
  maxY: number
  currency?: Currency
}

const W = 720
const H = 260
const ML = 56
const MR = 16
const MT = 16
const MB = 30

export function BarChart({
  months,
  income,
  expenses,
  maxY,
  currency = 'SAR',
}: BarChartProps): JSX.Element {
  const { dir, lang } = useI18n()
  const rtl = dir === 'rtl'
  const locale: 'ar' | 'en' = lang === 'ar' ? 'ar' : 'en'

  const n = months.length
  const plotW = W - ML - MR
  const plotH = H - MT - MB
  const bottom = MT + plotH
  const step = n > 0 ? plotW / n : 0
  const barW = step > 0 ? step * 0.36 : 0
  const barGap = step > 0 ? step * 0.28 : 0
  const max = maxY > 0 ? maxY : 0
  const at = (values: readonly number[], i: number): number =>
    i >= 0 && i < values.length ? values[i] : 0

  const yFor = (v: number): number => {
    if (max <= 0) return bottom
    const clamped = Math.max(0, Math.min(v, max))
    return bottom - (clamped / max) * plotH
  }

  // Mirror x coordinates when the document direction is rtl so that the
  // bars read right-to-left (first group rightmost).
  const mapX = (x: number, width = 0): number => (rtl ? W - x - width : x)

  const ticks: number[] = max > 0 ? [0, max] : [0]

  return (
    <svg
      data-chart=""
      viewBox={`0 0 ${W} ${H}`}
      style={{ width: '100%', height: 'auto', display: 'block' }}
    >
      {ticks.map((v) => {
        const y = yFor(v)
        return (
          <g key={`tick-${v}`}>
            <line
              x1={mapX(ML)}
              y1={y}
              x2={mapX(ML + plotW)}
              y2={y}
              style={{ stroke: 'var(--border)', strokeOpacity: 0.6 }}
            />
            <text
              x={mapX(ML - 8)}
              y={y + 4}
              textAnchor="end"
              style={{ fill: 'var(--ink-muted)' }}
            >
              {formatMoney(v, currency, locale)}
            </text>
          </g>
        )
      })}
      <line
        x1={mapX(ML)}
        y1={bottom}
        x2={mapX(ML + plotW)}
        y2={bottom}
        style={{ stroke: 'var(--border)' }}
      />
      {months.map((month, i) => {
        const gx = ML + i * step + step / 2
        const start = gx - step / 2
        const inc = at(income, i)
        const exp = at(expenses, i)
        const incTop = yFor(inc)
        const expTop = yFor(exp)
        return (
          <g key={i}>
            <rect
              x={mapX(start, barW)}
              y={incTop}
              width={barW}
              height={Math.max(0, bottom - incTop)}
              style={{ fill: 'var(--primary)' }}
            >
              <title>{`${month}: ${formatMoney(inc, currency, locale)}`}</title>
            </rect>
            <rect
              x={mapX(start + barW + barGap, barW)}
              y={expTop}
              width={barW}
              height={Math.max(0, bottom - expTop)}
              style={{ fill: 'var(--accent)' }}
            >
              <title>{`${month}: ${formatMoney(exp, currency, locale)}`}</title>
            </rect>
            <text
              x={mapX(gx)}
              y={H - MB + 14}
              textAnchor="middle"
              style={{ fill: 'var(--ink-muted)' }}
            >
              {month}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
