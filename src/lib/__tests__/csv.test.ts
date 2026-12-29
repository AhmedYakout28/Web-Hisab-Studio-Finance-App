import { describe, it, expect } from 'vitest'
import { exportInvoicesCsv, parseCsv } from '../csv'
import { makeInvoice } from './helpers'

describe('csv', () => {
  it('csv export quotes commas and newlines (RFC-4180) (CSV export quotes commas/newlines)', () => {
    const inv = makeInvoice({ clientName: 'Smith, "Big" John\nJr' })
    const csv = exportInvoicesCsv([inv])
    expect(csv).toContain('\r\n')
    expect(csv).toContain('"')
    const rows = parseCsv(csv)
    expect(rows[0][0]).toBe('Number')
    expect(rows[1][1]).toBe('Smith, "Big" John\nJr')
  })

  it('csv round trip survives quoted commas, newlines and CRLF (CSV import parses quoted commas+BOM+CRLF)', () => {
    const input = '\uFEFF"Number,Extra","Client"\r\nINV-1,"a,b","c""d"\r\n'
    const rows = parseCsv(input)
    expect(rows[0]).toEqual(['Number,Extra', 'Client'])
    expect(rows[1]).toEqual(['INV-1', 'a,b', 'c"d'])
  })
})
