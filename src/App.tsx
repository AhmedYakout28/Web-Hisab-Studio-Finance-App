import { useMemo, useState } from 'react'
import { Layout } from './components/Layout'
import { KpiCard } from './components/KpiCard'
import { BarChart } from './components/BarChart'
import { InvoiceForm, type ClientInvoice } from './components/InvoiceForm'
import { InvoiceList } from './components/InvoiceList'
import { InvoicePreview } from './components/InvoicePreview'
import { ExpensePanel } from './components/ExpensePanel'
import { ImportExport } from './components/ImportExport'
import { type NavKey } from './components/NavBar'
import { useI18n } from './i18n'
import { loadData, saveData } from './lib/storage'
import { computeTotals } from './lib/invoice'
import {
  netProfit,
  removeExpense,
  totalExpenses,
  updateExpense as updateExpenseList,
} from './lib/expenses'
import { monthKey } from './lib/date'
import type { AppData, Currency, Expense, Invoice } from './lib/types'

const CHART_MONTHS = 12

function lastMonthKeys(count: number): string[] {
  const now = new Date()
  const keys: string[] = []
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  return keys
}

function monthLabel(key: string, locale: 'ar' | 'en'): string {
  const [year, month] = key.split('-')
  const date = new Date(Number(year), Number(month) - 1, 1)
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-EG' : 'en-US', {
    month: 'short',
  }).format(date)
}

function totalsForMonth(invoices: Invoice[], month: string): number {
  return invoices
    .filter((inv) => monthKey(inv.issueDate) === month)
    .reduce((sum, inv) => sum + computeTotals(inv).total, 0)
}

function expensesForMonth(expenses: Expense[], month: string): number {
  return expenses
    .filter((e) => monthKey(e.date) === month)
    .reduce((sum, e) => sum + e.amountMinor, 0)
}

interface ChartData {
  months: string[]
  income: number[]
  expenses: number[]
  maxY: number
}

function buildChartData(
  invoices: Invoice[],
  expenses: Expense[],
  locale: 'ar' | 'en',
): ChartData {
  const keys = lastMonthKeys(CHART_MONTHS)
  const months = keys.map((key) => monthLabel(key, locale))
  const income = keys.map((key) => totalsForMonth(invoices, key))
  const expenseSeries = keys.map((key) => expensesForMonth(expenses, key))
  const maxY = expenseSeries.concat(income).reduce((m, v) => (v > m ? v : m), 0)
  return { months, income, expenses: expenseSeries, maxY }
}

export default function App(): JSX.Element {
  const { t, lang } = useI18n()
  const [data, setData] = useState<AppData>(() => loadData())
  const [view, setView] = useState<NavKey>('dashboard')
  const [editing, setEditing] = useState<ClientInvoice | null>(null)
  const [previewInvoice, setPreviewInvoice] = useState<ClientInvoice | null>(null)
  const locale: 'ar' | 'en' = lang === 'ar' ? 'ar' : 'en'
  const currency: Currency =
    data.invoices.length > 0 ? data.invoices[0].currency : 'SAR'

  const totalInvoiced = useMemo(
    () => data.invoices.reduce((sum, inv) => sum + computeTotals(inv).total, 0),
    [data.invoices],
  )
  const paidTotal = useMemo(
    () =>
      data.invoices
        .filter((inv) => inv.status === 'paid')
        .reduce((sum, inv) => sum + computeTotals(inv).total, 0),
    [data.invoices],
  )
  const overdueTotal = useMemo(
    () =>
      data.invoices
        .filter((inv) => inv.status === 'overdue')
        .reduce((sum, inv) => sum + computeTotals(inv).total, 0),
    [data.invoices],
  )
  const expenseTotal = useMemo(() => totalExpenses(data.expenses), [data.expenses])
  const net = useMemo(
    () => netProfit(data.invoices, data.expenses),
    [data.invoices, data.expenses],
  )

  const kpis: ReadonlyArray<{ key: string; label: string; amountMinor: number }> = [
    { key: 'totalInvoiced', label: t.kpiTotalInvoiced, amountMinor: totalInvoiced },
    { key: 'paid', label: t.kpiPaid, amountMinor: paidTotal },
    { key: 'overdue', label: t.kpiOverdue, amountMinor: overdueTotal },
    { key: 'expenses', label: t.kpiExpenses, amountMinor: expenseTotal },
    { key: 'netProfit', label: t.kpiNetProfit, amountMinor: net },
  ]

  const chart = useMemo(
    () => buildChartData(data.invoices, data.expenses, locale),
    [data.invoices, data.expenses, locale],
  )

  function submitInvoice(invoice: ClientInvoice): void {
    const exists = data.invoices.some((i) => i.id === invoice.id)
    const invoices = exists
      ? data.invoices.map((i) => (i.id === invoice.id ? invoice : i))
      : [invoice, ...data.invoices]
    const next: AppData = { ...data, invoices }
    setData(next)
    saveData(next)
  }

  function deleteInvoice(id: string): void {
    const next: AppData = {
      ...data,
      invoices: data.invoices.filter((i) => i.id !== id),
    }
    setData(next)
    saveData(next)
  }

  function addExpense(expense: Expense): void {
    const next: AppData = { ...data, expenses: [expense, ...data.expenses] }
    setData(next)
    saveData(next)
  }

  function updateExpense(expense: Expense): void {
    const next: AppData = {
      ...data,
      expenses: updateExpenseList(data.expenses, expense),
    }
    setData(next)
    saveData(next)
  }

  function deleteExpense(id: string): void {
    const next: AppData = {
      ...data,
      expenses: removeExpense(data.expenses, id),
    }
    setData(next)
    saveData(next)
  }

  function handleImport(next: AppData): void {
    setData(next)
    saveData(next)
  }

  return (
    <Layout onNavigate={setView} active={view}>
      <div hidden={view !== 'dashboard'}>
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-ink">{t.dashboardTitle}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t.tagline}</p>
        </div>
        <section
          aria-label={t.dashboardTitle}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {kpis.map((kpi) => (
            <KpiCard
              key={kpi.key}
              label={kpi.label}
              amountMinor={kpi.amountMinor}
              currency={currency}
              locale={locale}
            />
          ))}
        </section>
        <section aria-label={t.dashboardTitle} className="mt-8">
          <BarChart
            months={chart.months}
            income={chart.income}
            expenses={chart.expenses}
            maxY={chart.maxY}
            currency={currency}
          />
        </section>
      </div>

      <div hidden={view !== 'invoices'}>
        <InvoiceForm key={editing?.id ?? 'new'} initial={editing} onSubmit={submitInvoice} />
        <InvoiceList
          invoices={data.invoices}
          onEdit={setEditing}
          onPreview={setPreviewInvoice}
          onDelete={deleteInvoice}
        />
        <InvoicePreview invoice={previewInvoice} />
      </div>

      <div hidden={view !== 'expenses'}>
        <ExpensePanel
          expenses={data.expenses}
          currency={currency}
          onAdd={addExpense}
          onUpdate={updateExpense}
          onDelete={deleteExpense}
        />
      </div>

      <div hidden={view !== 'data'}>
        <ImportExport data={data} onImport={handleImport} />
      </div>
    </Layout>
  )
}
