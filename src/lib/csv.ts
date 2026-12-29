import type { Invoice } from './types'
import { computeTotals } from './invoice'

function csvEscape(field: string): string {
  if (/[",\r\n]/.test(field)) {
    return '"' + field.replace(/"/g, '""') + '"'
  }
  return field
}

function csvRow(cells: string[]): string {
  return cells.map(csvEscape).join(',')
}

export function exportInvoicesCsv(invoices: Invoice[]): string {
  const header = ['Number', 'Client', 'IssueDate', 'DueDate', 'Currency', 'Status', 'Subtotal', 'Discount', 'VAT', 'Total']
  const rows = invoices.map((inv) => {
    const t = computeTotals(inv)
    return [
      inv.number,
      inv.clientName,
      inv.issueDate,
      inv.dueDate,
      inv.currency,
      inv.status,
      String(t.subtotal),
      String(t.discount),
      String(t.vat),
      String(t.total),
    ]
  })
  const lines = [header, ...rows].map(csvRow)
  return '\uFEFF' + lines.join('\r\n') + '\r\n'
}

/** RFC-4180 parser: quoted fields, doubled quotes, CRLF/LF, BOM. */
export function parseCsv(text: string): string[][] {
  const input = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false
  let i = 0
  while (i < input.length) {
    const c = input[i]
    if (inQuotes) {
      if (c === '"') {
        if (input[i + 1] === '"') {
          field += '"'
          i += 2
          continue
        }
        inQuotes = false
        i++
        continue
      }
      field += c
      i++
      continue
    }
    if (c === '"') {
      inQuotes = true
      i++
      continue
    }
    if (c === ',') {
      row.push(field)
      field = ''
      i++
      continue
    }
    if (c === '\r' || c === '\n') {
      if (c === '\r' && input[i + 1] === '\n') i++
      row.push(field)
      field = ''
      rows.push(row)
      row = []
      i++
      continue
    }
    field += c
    i++
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    rows.push(row)
  }
  return rows
}
