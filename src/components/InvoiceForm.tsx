import { useMemo, useState, type FormEvent } from 'react'
import { useI18n } from '../i18n'
import { computeTotals } from '../lib/invoice'
import { formatMoney, parseMoney } from '../lib/money'
import { sanitizeText } from '../lib/sanitize'
import type { Currency, DiscountType, Invoice, InvoiceStatus } from '../lib/types'

/**
 * Client contact fields live on the invoice record even though the base domain
 * model in src/lib/types.ts only carries clientName — extended locally so the
 * builder can persist/store the client block without touching lib logic.
 */
export interface ClientInvoice extends Invoice {
  clientEmail?: string
  clientAddress?: string
}

interface DraftItem {
  id: string
  description: string
  qty: string
  unitPriceMinor: string
}

export interface DraftInvoice {
  clientName: string
  clientEmail: string
  clientAddress: string
  issueDate: string
  dueDate: string
  currency: Currency
  status: InvoiceStatus
  items: DraftItem[]
  discountType: DiscountType
  discountValue: string
  notes: string
}

function makeItemId(): string {
  return `item_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function makeInvoiceId(): string {
  return `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function toISODate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function plusDaysISO(days: number): string {
  return toISODate(new Date(Date.now() + days * 86400000))
}

function emptyDraft(): DraftInvoice {
  return {
    clientName: '',
    clientEmail: '',
    clientAddress: '',
    issueDate: toISODate(new Date()),
    dueDate: plusDaysISO(14),
    currency: 'SAR',
    status: 'draft',
    items: [{ id: makeItemId(), description: '', qty: '1', unitPriceMinor: '0' }],
    discountType: 'none',
    discountValue: '0',
    notes: '',
  }
}

function draftFromInvoice(inv: ClientInvoice): DraftInvoice {
  return {
    clientName: inv.clientName,
    clientEmail: inv.clientEmail ?? '',
    clientAddress: inv.clientAddress ?? '',
    issueDate: inv.issueDate,
    dueDate: inv.dueDate,
    currency: inv.currency,
    status: inv.status,
    items: (inv.items ?? []).map((item) => ({
      id: item.id,
      description: item.description,
      qty: String(item.qty ?? 0),
      unitPriceMinor: String(Math.round((item.unitPriceMinor ?? 0) / 100)),
    })),
    discountType: inv.discountType,
    discountValue: String(inv.discountValue ?? 0),
    notes: inv.notes ?? '',
  }
}

function nextNumberFor(initial: ClientInvoice | null | undefined): string {
  const base = initial?.number ?? 'INV-000'
  const n = parseInt(base.replace(/\D/g, ''), 10) + 1
  return `INV-${String(n).padStart(3, '0')}`
}

interface InvoiceFormProps {
  initial?: ClientInvoice | null
  onSubmit: (invoice: ClientInvoice) => void
}

export function InvoiceForm({ initial, onSubmit }: InvoiceFormProps): JSX.Element {
  const { t, lang } = useI18n()
  const locale = lang === 'ar' ? 'ar' : 'en'
  const [draft, setDraft] = useState<DraftInvoice>(() => (initial ? draftFromInvoice(initial) : emptyDraft()))
  const [error, setError] = useState<string | null>(null)

  function updateDraft(patch: Partial<DraftInvoice>): void {
    setDraft((prev) => ({ ...prev, ...patch }))
  }

  function updateItem(id: string, patch: Partial<DraftItem>): void {
    setDraft((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }))
  }

  function addItem(): void {
    setDraft((prev) => ({
      ...prev,
      items: [...prev.items, { id: makeItemId(), description: '', qty: '1', unitPriceMinor: '0' }],
    }))
  }

  function removeItem(id: string): void {
    setDraft((prev) => ({ ...prev, items: prev.items.filter((item) => item.id !== id) }))
  }

  const invoice: Invoice = useMemo(
    () => ({
      id: initial?.id ?? 'draft',
      number: initial?.number ?? '',
      clientName: draft.clientName,
      issueDate: draft.issueDate,
      dueDate: draft.dueDate,
      currency: draft.currency,
      status: draft.status,
      items: draft.items.map((item) => ({
        id: item.id,
        description: item.description,
        qty: Math.max(0, Math.floor(Number(item.qty) || 0)),
        unitPriceMinor: Math.max(0, Math.round(parseMoney(item.unitPriceMinor, draft.currency))),
      })),
      discountType: draft.discountType,
      discountValue:
        draft.discountType === 'percent'
          ? Math.max(0, Number(draft.discountValue) || 0)
          : Math.max(0, Math.round(parseMoney(draft.discountValue, draft.currency))),
    }),
    [draft, initial],
  )

  const totals = computeTotals(invoice)

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const clientName = sanitizeText(draft.clientName)
    if (clientName === '') {
      setError(t.invoiceRequiredClient)
      return
    }
    const usableItems = draft.items.filter((item) => item.description.trim() !== '')
    if (usableItems.length === 0) {
      setError(t.invoiceRequiredItem)
      return
    }
    setError(null)
    const created: ClientInvoice = {
      id: initial?.id ?? makeInvoiceId(),
      number: initial?.number ?? nextNumberFor(initial),
      clientName,
      clientEmail: sanitizeText(draft.clientEmail),
      clientAddress: sanitizeText(draft.clientAddress),
      issueDate: draft.issueDate,
      dueDate: draft.dueDate,
      currency: draft.currency,
      status: draft.status,
      items: usableItems.map((item) => ({
        id: item.id,
        description: sanitizeText(item.description),
        qty: Math.max(0, Math.floor(Number(item.qty) || 0)),
        unitPriceMinor: Math.max(0, Math.round(parseMoney(item.unitPriceMinor, draft.currency))),
      })),
      discountType: draft.discountType,
      discountValue:
        draft.discountType === 'percent'
          ? Math.max(0, Number(draft.discountValue) || 0)
          : Math.max(0, Math.round(parseMoney(draft.discountValue, draft.currency))),
      notes: sanitizeText(draft.notes),
    }
    onSubmit(created)
    if (!initial) {
      setDraft(emptyDraft())
    }
  }

  const currencyOptions: ReadonlyArray<{ value: Currency; label: string }> = [
    { value: 'SAR', label: 'SAR' },
    { value: 'EGP', label: 'EGP' },
    { value: 'USD', label: 'USD' },
  ]

  const statusOptions: ReadonlyArray<{ value: InvoiceStatus; label: string }> = [
    { value: 'draft', label: t.invoiceStatusDraft },
    { value: 'sent', label: t.invoiceStatusSent },
    { value: 'paid', label: t.invoiceStatusPaid },
    { value: 'overdue', label: t.invoiceStatusOverdue },
  ]

  const inputClass =
    'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-primary'

  return (
    <form
      id="invoice-form"
      data-testid="invoice-form"
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6"
      aria-label={t.invoiceTitle}
    >
      <div>
        <h2 className="text-2xl font-bold text-ink">{initial ? t.invoiceEditTitle : t.invoiceNewTitle}</h2>
        <p className="mt-1 text-sm text-ink-muted">{t.tagline}</p>
      </div>

      {error ? (
        <p role="alert" data-testid="invoice-form-error" className="rounded-md border border-accent bg-accent/10 p-3 text-sm text-accent">
          {error}
        </p>
      ) : null}

      <section aria-labelledby="invoice-client-heading" className="rounded-lg border border-border bg-surface-2 p-4">
        <h3 id="invoice-client-heading" className="text-lg font-semibold text-ink">
          {t.invoiceClient}
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="invoice-client-name" className="block text-sm font-medium text-ink">
              {t.invoiceClientName}
            </label>
            <input
              id="invoice-client-name"
              data-testid="invoice-client-name"
              type="text"
              className={inputClass}
              value={draft.clientName}
              onChange={(event) => updateDraft({ clientName: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="invoice-client-email" className="block text-sm font-medium text-ink">
              {t.invoiceClientEmail}
            </label>
            <input
              id="invoice-client-email"
              data-testid="invoice-client-email"
              type="email"
              className={inputClass}
              value={draft.clientEmail}
              onChange={(event) => updateDraft({ clientEmail: event.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="invoice-client-address" className="block text-sm font-medium text-ink">
              {t.invoiceClientAddress}
            </label>
            <input
              id="invoice-client-address"
              data-testid="invoice-client-address"
              type="text"
              className={inputClass}
              value={draft.clientAddress}
              onChange={(event) => updateDraft({ clientAddress: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="invoice-issue-date" className="block text-sm font-medium text-ink">
              {t.invoiceIssueDate}
            </label>
            <input
              id="invoice-issue-date"
              data-testid="invoice-issue-date"
              type="date"
              className={inputClass}
              value={draft.issueDate}
              onChange={(event) => updateDraft({ issueDate: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="invoice-due-date" className="block text-sm font-medium text-ink">
              {t.invoiceDueDate}
            </label>
            <input
              id="invoice-due-date"
              data-testid="invoice-due-date"
              type="date"
              className={inputClass}
              value={draft.dueDate}
              onChange={(event) => updateDraft({ dueDate: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="invoice-currency" className="block text-sm font-medium text-ink">
              {t.invoiceCurrency}
            </label>
            <select
              id="invoice-currency"
              data-testid="invoice-currency"
              className={inputClass}
              value={draft.currency}
              onChange={(event) => updateDraft({ currency: event.target.value as Currency })}
            >
              {currencyOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="invoice-status" className="block text-sm font-medium text-ink">
              {t.invoiceStatus}
            </label>
            <select
              id="invoice-status"
              data-testid="invoice-status"
              className={inputClass}
              value={draft.status}
              onChange={(event) => updateDraft({ status: event.target.value as InvoiceStatus })}
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <section aria-labelledby="invoice-items-heading" className="rounded-lg border border-border bg-surface-2 p-4">
        <div className="flex items-center justify-between">
          <h3 id="invoice-items-heading" className="text-lg font-semibold text-ink">
            {t.invoiceItemDescription}
          </h3>
          <button type="button" data-testid="invoice-item-add" onClick={addItem} className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary">
            {t.invoiceAddItem}
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {draft.items.map((item) => (
            <div key={item.id} data-testid="invoice-item" className="rounded-md border border-border bg-surface p-3">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-12 md:gap-2">
                <input
                  data-testid="invoice-item-description"
                  type="text"
                  aria-label={t.invoiceItemDescription}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-ink md:col-span-5"
                  value={item.description}
                  onChange={(event) => updateItem(item.id, { description: event.target.value })}
                />
                <input
                  data-testid="invoice-item-qty"
                  type="number"
                  min={0}
                  aria-label={t.invoiceItemQty}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-ink md:col-span-2"
                  value={item.qty}
                  onChange={(event) => updateItem(item.id, { qty: event.target.value })}
                />
                <input
                  data-testid="invoice-item-unit-price"
                  type="number"
                  min={0}
                  step="0.01"
                  aria-label={t.invoiceItemUnitPrice}
                  className="w-full rounded-md border border-border bg-surface px-3 py-2 text-ink md:col-span-3"
                  value={item.unitPriceMinor}
                  onChange={(event) => updateItem(item.id, { unitPriceMinor: event.target.value })}
                />
                <button
                  type="button"
                  data-testid="invoice-item-remove"
                  aria-label={t.invoiceDelete}
                  onClick={() => removeItem(item.id)}
                  className="rounded-md border border-border px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary md:col-span-2"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="invoice-discount-heading" className="rounded-lg border border-border bg-surface-2 p-4">
        <h3 id="invoice-discount-heading" className="text-lg font-semibold text-ink">
          {t.invoiceDiscount}
        </h3>
        <div className="mt-3 flex flex-wrap gap-4">
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="radio"
              name="invoice-discount-type"
              data-testid="invoice-discount-percent"
              checked={draft.discountType === 'percent'}
              onChange={() => updateDraft({ discountType: 'percent', discountValue: '0' })}
              className="accent-primary"
            />
            {t.invoiceDiscountPercent}
          </label>
          <label className="flex items-center gap-2 text-sm text-ink">
            <input
              type="radio"
              name="invoice-discount-type"
              data-testid="invoice-discount-amount"
              checked={draft.discountType === 'amount'}
              onChange={() => updateDraft({ discountType: 'amount', discountValue: '0' })}
              className="accent-primary"
            />
            {t.invoiceDiscountAmount}
          </label>
        </div>
        {draft.discountType !== 'none' ? (
          <div className="mt-3 max-w-xs">
            <label htmlFor="invoice-discount-value" className="block text-sm font-medium text-ink">
              {draft.discountType === 'percent' ? t.invoiceDiscountPercent : t.invoiceDiscountAmount}
            </label>
            <input
              id="invoice-discount-value"
              data-testid="invoice-discount-value"
              type="number"
              min={0}
              step={draft.discountType === 'percent' ? '1' : '0.01'}
              className={inputClass}
              value={draft.discountValue}
              onChange={(event) => updateDraft({ discountValue: event.target.value })}
            />
          </div>
        ) : null}
      </section>

      <section aria-labelledby="invoice-notes-heading" className="rounded-lg border border-border bg-surface-2 p-4">
        <h3 id="invoice-notes-heading" className="text-lg font-semibold text-ink">
          {t.invoiceNotes}
        </h3>
        <div className="mt-3">
          <label htmlFor="invoice-notes" className="sr-only">
            {t.invoiceNotes}
          </label>
          <textarea
            id="invoice-notes"
            data-testid="invoice-notes"
            rows={3}
            className={`${inputClass} resize-y`}
            value={draft.notes}
            onChange={(event) => updateDraft({ notes: event.target.value })}
          />
        </div>
      </section>

      <section aria-labelledby="invoice-totals-heading" className="rounded-lg border border-border bg-surface-2 p-4" data-testid="invoice-totals">
        <h3 id="invoice-totals-heading" className="text-lg font-semibold text-ink">
          {t.invoiceTotal}
        </h3>
        <dl className="mt-3 space-y-2">
          <div className="flex items-center justify-between text-sm text-ink">
            <dt>{t.invoiceSubtotal}</dt>
            <dd className="font-medium">
              <span className="bidi-isolate">{formatMoney(totals.subtotal, draft.currency, locale)}</span>
            </dd>
          </div>
          <div className="flex items-center justify-between text-sm text-ink">
            <dt>{t.invoiceDiscount}</dt>
            <dd className="font-medium">
              <span className="bidi-isolate">{formatMoney(totals.discount, draft.currency, locale)}</span>
            </dd>
          </div>
          <div className="flex items-center justify-between text-sm text-ink">
            <dt>{t.invoiceVat}</dt>
            <dd className="font-medium">
              <span className="bidi-isolate">{formatMoney(totals.vat, draft.currency, locale)}</span>
            </dd>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2 text-base font-bold text-ink">
            <dt>{t.invoiceTotal}</dt>
            <dd className="font-bold">
              <span className="bidi-isolate">{formatMoney(totals.total, draft.currency, locale)}</span>
            </dd>
          </div>
        </dl>
      </section>

      <div className="flex flex-wrap gap-3">
        <button type="submit" data-testid="invoice-submit" className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-surface">
          {t.invoiceSubmit}
        </button>
        <button
          type="button"
          data-testid="invoice-cancel"
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
          onClick={() => {
            setDraft(initial ? draftFromInvoice(initial) : emptyDraft())
            setError(null)
          }}
        >
          {t.invoiceCancel}
        </button>
      </div>
    </form>
  )
}
