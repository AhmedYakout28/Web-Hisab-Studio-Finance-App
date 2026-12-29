import { describe, it, expect, beforeEach } from 'vitest'
import { saveData, loadData, defaultAppData, STORAGE_KEY } from '../storage'
import { makeInvoice, makeExpense } from './helpers'

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('localstorage save load round trips namespaced data', () => {
    const data = {
      version: 1,
      invoices: [makeInvoice()],
      expenses: [makeExpense()],
    }
    saveData(data)
    expect(localStorage.getItem(STORAGE_KEY)).toBeTruthy()
    const loaded = loadData()
    expect(loaded.version).toBe(1)
    expect(loaded.invoices).toEqual(data.invoices)
    expect(loaded.expenses).toEqual(data.expenses)
  })

  it('localstorage corrupt JSON falls back to defaults', () => {
    localStorage.setItem(STORAGE_KEY, '{not valid json')
    const loaded = loadData()
    expect(loaded).toEqual(defaultAppData())
  })

  it('localStorage migrates v0->v1', () => {
    localStorage.setItem('hisab-studio:v0', JSON.stringify({ invoices: [], expenses: [] }))
    const loaded = loadData()
    expect(loaded.version).toBe(1)
    expect(loaded.invoices).toEqual([])
    expect(loaded.expenses).toEqual([])
  })
})
