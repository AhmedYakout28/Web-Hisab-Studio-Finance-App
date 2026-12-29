import { useI18n } from '../i18n'
import { computeTotals } from '../lib/invoice'
import { formatMoney } from '../lib/money'
import { sanitizeText } from '../lib/sanitize'
import type { ClientInvoice } from './InvoiceForm'

interface InvoicePreviewProps {
  invoice: ClientInvoice | null
}

export function InvoicePreview({ invoice }: InvoicePreviewProps): JSX.Element {
  const { t, lang } = useI18n()
  const locale = lang === 'ar' ? 'ar' : 'en'
  const totals = invoice ? computeTotals(invoice) : null

  return (
    <div id="invoice-print" data-testid="invoice-print" className="rounded-lg border border-border bg-surface-2 p-6 text-ink">
      {invoice ? (
        <div className="mx-auto max-w-3xl space-y-6">
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
            <div>
              <p className="text-2xl font-bold text-ink">{t.invoiceBrand}</p>
              <p className="mt-1 text-sm text-ink-muted">
                {t.invoiceNumber}: <span className="bidi-isolate">{invoice.number}</span>
              </p>
            </div>
            <div className="text-start sm:text-end">
              <p className="text-sm text-ink-muted">
                {t.invoiceIssueDate}: {invoice.issueDate}
              </p>
              <p className="text-sm text-ink-muted">
                {t.invoiceDueDate}: {invoice.dueDate}
              </p>
            </div>
          </header>

          <section aria-label={t.invoiceClient}>
            <h3 className="text-lg font-semibold text-ink">{t.invoiceClient}</h3>
            <p className="mt-1 text-ink">{sanitizeText(invoice.clientName)}</p>
            {invoice.clientEmail ? <p className="text-sm text-ink-muted">{sanitizeText(invoice.clientEmail)}</p> : null}
            {invoice.clientAddress ? <p className="text-sm text-ink-muted">{sanitizeText(invoice.clientAddress)}</p> : null}
          </section>

          <section aria-label={t.invoiceItemDescription}>
            <h3 className="text-lg font-semibold text-ink">{t.invoiceItemDescription}</h3>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[420px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border text-ink">
                    <th scope="col" className="p-2 text-start font-semibold">
                      {t.invoiceItemDescription}
                    </th>
                    <th scope="col" className="p-2 text-center font-semibold">
                      {t.invoiceItemQty}
                    </th>
                    <th scope="col" className="p-2 text-start font-semibold">
                      {t.invoiceItemUnitPrice}
                    </th>
                    <th scope="col" className="p-2 text-start font-semibold">
                      {t.invoiceTotal}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((item) => {
                    const line = item.qty * item.unitPriceMinor
                    return (
                      <tr key={item.id} className="border-b border-border">
                        <td className="p-2 text-ink">{sanitizeText(item.description)}</td>
                        <td className="p-2 text-center text-ink">{item.qty}</td>
                        <td className="p-2 text-start text-ink">
                          <span className="bidi-isolate">{formatMoney(item.unitPriceMinor, invoice.currency, locale)}</span>
                        </td>
                        <td className="p-2 text-start text-ink">
                          <span className="bidi-isolate">{formatMoney(line, invoice.currency, locale)}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {invoice.items.length === 0 ? <p className="mt-2 text-sm text-ink-muted">{t.invoiceEmpty}</p> : null}
          </section>

          {invoice && totals ? (
          <section aria-label={t.invoiceTotal} className="space-y-1" data-testid="invoice-preview-totals">
            <div className="flex items-center justify-between text-sm text-ink">
              <span>{t.invoiceSubtotal}</span>
              <span className="font-medium">
                <span className="bidi-isolate">{formatMoney(totals.subtotal, invoice.currency, locale)}</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-ink">
              <span>{t.invoiceDiscount}</span>
              <span className="font-medium">
                <span className="bidi-isolate">{formatMoney(totals.discount, invoice.currency, locale)}</span>
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-ink">
              <span>{t.invoiceVat}</span>
              <span className="font-medium">
                <span className="bidi-isolate">{formatMoney(totals.vat, invoice.currency, locale)}</span>
              </span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2 text-base font-bold text-ink">
              <span>{t.invoiceTotal}</span>
              <span className="font-bold">
                <span className="bidi-isolate">{formatMoney(totals.total, invoice.currency, locale)}</span>
              </span>
            </div>
          </section>
          ) : null}

          <footer className="border-t border-border pt-4 text-sm text-ink-muted">
            <p>
              {t.invoicePaymentTerms}: {invoice.dueDate}
            </p>
            <p className="mt-2">{t.invoiceThankYou}</p>
          </footer>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl">
          <p>{t.invoiceEmpty}</p>
        </div>
      )}
    </div>
  )
}
