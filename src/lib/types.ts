// Domain model for Hisab Studio. All money is stored as integer MINOR units
// (halalas / piastres / cents) — never floats.

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue'
export type Currency = 'SAR' | 'EGP' | 'USD'
export type DiscountType = 'none' | 'percent' | 'amount'

export const INVOICE_STATUSES: readonly InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue']

export function isInvoiceStatus(value: unknown): value is InvoiceStatus {
  return typeof value === 'string' && (INVOICE_STATUSES as readonly string[]).includes(value)
}

export interface InvoiceItem {
  id: string
  description: string
  qty: number
  unitPriceMinor: number
}

export interface Invoice {
  id: string
  number: string
  clientName: string
  issueDate: string
  dueDate: string
  currency: Currency
  status: InvoiceStatus
  items: InvoiceItem[]
  discountType: DiscountType
  discountValue: number
  notes?: string
}

export interface Expense {
  id: string
  category: string
  description: string
  amountMinor: number
  date: string
}

export interface AppData {
  version: number
  invoices: Invoice[]
  expenses: Expense[]
}
