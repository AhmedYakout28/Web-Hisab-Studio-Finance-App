import type { AppData, Expense, Invoice } from './types'

export const STORAGE_NAMESPACE = 'hisab-studio'
export const STORAGE_VERSION = 1
export const STORAGE_KEY = `${STORAGE_NAMESPACE}:v${STORAGE_VERSION}`
const LEGACY_KEY = `${STORAGE_NAMESPACE}:v0`

export function defaultAppData(): AppData {
  return { version: STORAGE_VERSION, invoices: [], expenses: [] }
}

function migrate(raw: unknown): AppData {
  if (typeof raw !== 'object' || raw === null) return defaultAppData()
  const obj = raw as Record<string, unknown>
  const invoices = Array.isArray(obj.invoices) ? (obj.invoices as Invoice[]) : []
  const expenses = Array.isArray(obj.expenses) ? (obj.expenses as Expense[]) : []
  return { version: STORAGE_VERSION, invoices, expenses }
}

export function saveData(data: AppData, key: string = STORAGE_KEY): void {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // storage quota / unavailable — persistence is best effort
  }
}

export function loadData(key: string = STORAGE_KEY): AppData {
  try {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(key)
    } catch {
      raw = null
    }
    if (raw === null || raw === undefined) {
      // legacy v0 payload lived under a different key
      try {
        const legacy = localStorage.getItem(LEGACY_KEY)
        if (legacy !== null) raw = legacy
      } catch {
        // ignore
      }
    }
    if (raw === null || raw === undefined) return defaultAppData()
    return migrate(JSON.parse(raw))
  } catch {
    // corrupt JSON or unavailable storage — return defaults, never throw
    return defaultAppData()
  }
}
