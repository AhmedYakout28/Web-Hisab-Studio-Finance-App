import type { Expense, Invoice } from './types'
import { computeTotals } from './invoice'

export interface ExpenseInput {
  id?: string
  category: string
  description: string
  amountMinor: number
  date: string
}

function makeId(): string {
  return `exp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

export function createExpense(input: ExpenseInput): Expense {
  return {
    id: input.id ?? makeId(),
    category: input.category,
    description: input.description,
    amountMinor: input.amountMinor,
    date: input.date,
  }
}

export function updateExpense(expenses: Expense[], updated: Expense): Expense[] {
  return expenses.map((e) => (e.id === updated.id ? updated : e))
}

export function removeExpense(expenses: Expense[], id: string): Expense[] {
  return expenses.filter((e) => e.id !== id)
}

export function totalExpenses(expenses: Expense[]): number {
  return expenses.reduce((sum, e) => sum + e.amountMinor, 0)
}

export function netProfit(invoices: Invoice[], expenses: Expense[]): number {
  const paidTotal = invoices
    .filter((inv) => inv.status === 'paid')
    .reduce((sum, inv) => sum + computeTotals(inv).total, 0)
  return paidTotal - totalExpenses(expenses)
}
