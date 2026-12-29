import { useMemo, useState } from 'react'
import { useI18n } from '../i18n'
import { computeTotals, filterInvoices } from '../lib/invoice'
import { formatMoney } from '../lib/money'
import type { ClientInvoice } from './InvoiceForm'
import type { InvoiceStatus } from '../lib/types'

export interface InvoiceListProps {
  invoices: ClientInvoice[]
  onEdit: (invoice: ClientInvoice) => void
  onPreview: (invoice: ClientInvoice) => void
  onDelete: (id: string) => void
}

const STATUS_BADGE_CLASS: Record<InvoiceStatus, string> = {
  draft: 'bg-surface-2 text-ink-muted',
  sent: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  paid: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  overdue: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
}

export function InvoiceList({
  invoices,
  onEdit,
  onPreview,
  onDelete,
}: InvoiceListProps): JSX.Element {
  const { t, lang } = useI18n()
  const locale = lang === 'ar' ? 'ar' : 'en'
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | 'all'>('all')

  const filtered = useMemo(
    () => filterInvoices(invoices, { query, status }),
    [invoices, query, status],
  )

  const statusLabels: Record<InvoiceStatus, string> = {
    draft: t.invoiceStatusDraft,
    sent: t.invoiceStatusSent,
    paid: t.invoiceStatusPaid,
    overdue: t.invoiceStatusOverdue,
  }

  return (
    <section id="invoice-list" aria-labelledby="invoice-list-title" className="space-y-4" data-testid="invoice-list">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="invoice-list-title" className="text-2xl font-bold text-ink">
          {t.invoiceListTitle}
        </h2>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t.invoiceSearch}
          aria-label={t.invoiceSearch}
          data-testid="invoice-search"
          className="w-full rounded-md border border-border bg-surface px-3 py-2 text-ink sm:w-64"
        />
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor="invoice-status-filter" className="text-sm font-medium text-ink">
          {t.invoiceStatus}
        </label>
        <select
          id="invoice-status-filter"
          data-testid="invoice-status-filter"
          value={status}
          onChange={(event) => setStatus(event.target.value as InvoiceStatus | 'all')}
          className="rounded-md border border-border bg-surface px-3 py-2 text-ink"
        >
          <option value="all">{t.invoiceFilterAll}</option>
          <option value="draft">{t.invoiceStatusDraft}</option>
          <option value="sent">{t.invoiceStatusSent}</option>
          <option value="paid">{t.invoiceStatusPaid}</option>
          <option value="overdue">{t.invoiceStatusOverdue}</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-2 text-ink">
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceNumber}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceClient}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceIssueDate}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceDueDate}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceCurrency}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceTotal}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceStatus}
              </th>
              <th scope="col" className="p-3 text-start font-semibold">
                {t.invoiceEdit}
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inv) => {
              const totals = computeTotals(inv)
              return (
                <tr key={inv.id} data-testid="invoice-row" data-invoice-id={inv.id} className="border-b border-border last:border-b-0">
                  <td className="p-3 text-ink">{inv.number}</td>
                  <td className="p-3 text-ink">{inv.clientName}</td>
                  <td className="p-3 text-ink">{inv.issueDate}</td>
                  <td className="p-3 text-ink">{inv.dueDate}</td>
                  <td className="p-3 text-ink">{inv.currency}</td>
                  <td className="p-3 text-ink">
                    <span className="bidi-isolate">{formatMoney(totals.total, inv.currency, locale)}</span>
                  </td>
                  <td className="p-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_BADGE_CLASS[inv.status]}`}>
                      {statusLabels[inv.status]}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-testid={`invoice-action-edit-${inv.id}`}
                        onClick={() => onEdit(inv)}
                        className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
                      >
                        {t.invoiceEdit}
                      </button>
                      <button
                        type="button"
                        data-testid={`invoice-action-preview-${inv.id}`}
                        onClick={() => onPreview(inv)}
                        className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
                      >
                        {t.invoicePreview}
                      </button>
                      <button
                        type="button"
                        data-testid={`invoice-action-delete-${inv.id}`}
                        onClick={() => onDelete(inv.id)}
                        className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-surface hover:text-primary"
                      >
                        {t.invoiceDelete}
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {filtered.length === 0 ? (
        <p data-testid="invoice-empty" className="rounded-lg border border-border bg-surface-2 p-6 text-center text-ink-muted">
          {t.invoiceEmpty}
        </p>
      ) : null}
    </section>
  )
}
