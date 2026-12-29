import { describe, it, expect } from 'vitest'
import { exportDataJson, importDataJson } from '../json'
import type { ImportResult } from '../json'
import { makeInvoice } from './helpers'

describe('json', () => {
  it('json import validation rejects unknown shapes', () => {
    const bad = importDataJson('{"invoices":"x","expenses":[]}')
    expect(bad.ok).toBe(false)
    const badRoot = importDataJson('[]')
    expect(badRoot.ok).toBe(false)
  })

  it('json corrupt fallback returns safe defaults', () => {
    const r: ImportResult = importDataJson('not json {{{')
    expect(r.ok).toBe(false)
  })

  it('json export then import round trips data', () => {
    const data = { version: 1, invoices: [makeInvoice()], expenses: [] }
    const r = importDataJson(exportDataJson(data))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.data.invoices).toHaveLength(1)
      expect(r.data.invoices[0].clientName).toBe('Acme')
    }
  })

  it('json import sanitizes payloads on import', () => {
    const payload = JSON.stringify({
      version: 1,
      invoices: [
        {
          id: '1',
          number: 'INV-1',
          clientName: '<img src=x onerror=alert(1)>',
          issueDate: '2026-01-01',
          dueDate: '2026-02-01',
          currency: 'SAR',
          status: 'sent',
          items: [],
          discountType: 'none',
          discountValue: 0,
          notes: '<b>note</b>',
        },
      ],
      expenses: [],
    })
    const r = importDataJson(payload)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.data.invoices[0].clientName).not.toContain('<img')
      expect(r.data.invoices[0].notes).not.toContain('<b>')
    }
  })
})
