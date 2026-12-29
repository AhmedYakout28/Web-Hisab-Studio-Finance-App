import { useMemo, useState, type FormEvent } from 'react'
import { useI18n } from '../i18n'
import type { Dictionary } from '../i18n/ar'
import { createExpense, totalExpenses, type ExpenseInput } from '../lib/expenses'
import { formatMoney, parseMoney, type Locale } from '../lib/money'
import { sanitizeText } from '../lib/sanitize'
import type { Currency, Expense } from '../lib/types'

const EXPENSE_CATEGORIES = ['software', 'hardware', 'marketing', 'travel', 'office', 'other'] as const

const CATEGORY_I18N_KEYS: Readonly<Record<string, keyof Dictionary>> = {
  software: 'expenseCategorySoftware',
  hardware: 'expenseCategoryHardware',
  marketing: 'expenseCategoryMarketing',
  travel: 'expenseCategoryTravel',
  office: 'expenseCategoryOffice',
  other: 'expenseCategoryOther',
}

export interface ExpensePanelProps {
  expenses: Expense[]
  currency: Currency
  onAdd: (expense: Expense) => void
  onUpdate: (expense: Expense) => void
  onDelete: (id: string) => void
}

interface DraftExpense {
  id: string | null
  category: string
  description: string
  amount: string
  date: string
}

function toISODate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function emptyDraft(): DraftExpense {
  return { id: null, category: 'other', description: '', amount: '', date: toISODate(new Date()) }
}

function draftFromExpense(expense: Expense): DraftExpense {
  return {
    id: expense.id,
    category: expense.category,
    description: expense.description,
    amount: String(Math.round(expense.amountMinor / 100)),
    date: expense.date,
  }
}

function categoryLabel(key: string, t: Dictionary): string {
  const dictKey = CATEGORY_I18N_KEYS[key]
  if (dictKey) return t[dictKey]
  return key
}

export function ExpensePanel({
  expenses,
  currency,
  onAdd,
  onUpdate,
  onDelete,
}: ExpensePanelProps): JSX.Element {
  const { t, lang } = useI18n()
  const locale: Locale = lang === 'ar' ? 'ar' : 'en'
  const [draft, setDraft] = useState<DraftExpense>(emptyDraft)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const categoryTotals = useMemo(() => {
    const totals = new Map<string, number>()
    for (const expense of expenses) {
      totals.set(expense.category, (totals.get(expense.category) ?? 0) + expense.amountMinor)
    }
    return Array.from(totals.entries()).sort((a, b) => b[1] - a[1])
  }, [expenses])

  const totalMinor = useMemo(() => totalExpenses(expenses), [expenses])
  const categoryValue = (EXPENSE_CATEGORIES as readonly string[]).includes(draft.category)
    ? draft.category
    : 'other'

  function updateDraft(patch: Partial<DraftExpense>): void {
    setDraft((prev) => ({ ...prev, ...patch }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    const description = sanitizeText(draft.description)
    if (description === '') {
      setError(t.expenseRequiredDescription)
      return
    }
    const input: ExpenseInput = {
      category: draft.category,
      description,
      amountMinor: parseMoney(draft.amount, currency),
      date: draft.date,
    }
    if (editingId) input.id = editingId
    const expense = createExpense(input)
    if (editingId) {
      onUpdate(expense)
      setEditingId(null)
    } else {
      onAdd(expense)
    }
    setDraft(emptyDraft())
    setError(null)
  }

  function startEdit(expense: Expense): void {
    setEditingId(expense.id)
    setDraft(draftFromExpense(expense))
    setError(null)
  }

  function cancelEdit(): void {
    setEditingId(null)
    setDraft(emptyDraft())
    setError(null)
  }

  function handleDelete(id: string): void {
    onDelete(id)
    if (editingId === id) {
      cancelEdit()
    }
  }

  const inputClass =
    'mt-1 w-full rounded-md border border-border bg-surface px-3 py-2 text-ink focus:outline-none focus:ring-2 focus:ring-primary'

  return (
    <section
      id="expense-panel"
      data-testid="expense-panel"
      aria-labelledby="expense-panel-title"
      className="space-y-6"
    >
      <div>
        <h1 id="expense-panel-title" className="text-2xl font-bold text-ink">
          {t.expenseTitle}
        </h1>
      </div>

      <form
        data-testid="expense-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4 rounded-lg border border-border bg-surface-2 p-4"
        aria-label={t.expenseTitle}
      >
        <h2 className="text-lg font-semibold text-ink">{t.expenseAdd}</h2>
        {error ? (
          <p role="alert" data-testid="expense-form-error" className="rounded-md border border-accent bg-accent/10 p-3 text-sm text-accent">
            {error}
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="expense-description" className="block text-sm font-medium text-ink">
              {t.expenseDescription}
            </label>
            <input
              id="expense-description"
              data-testid="expense-description"
              type="text"
              className={inputClass}
              value={draft.description}
              onChange={(event) => updateDraft({ description: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="expense-category" className="block text-sm font-medium text-ink">
              {t.expenseCategory}
            </label>
            <select
              id="expense-category"
              data-testid="expense-category"
              className={inputClass}
              value={categoryValue}
              onChange={(event) => updateDraft({ category: event.target.value })}
            >
              {(EXPENSE_CATEGORIES as readonly string[]).map((category) => (
                <option key={category} value={category}>
                  {categoryLabel(category, t)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="expense-amount" className="block text-sm font-medium text-ink">
              {t.expenseAmount}
            </label>
            <input
              id="expense-amount"
              data-testid="expense-amount"
              type="number"
              min={0}
              step="0.01"
              className={inputClass}
              value={draft.amount}
              onChange={(event) => updateDraft({ amount: event.target.value })}
            />
          </div>
          <div>
            <label htmlFor="expense-date" className="block text-sm font-medium text-ink">
              {t.expenseDate}
            </label>
            <input
              id="expense-date"
              data-testid="expense-date"
              type="date"
              className={inputClass}
              value={draft.date}
              onChange={(event) => updateDraft({ date: event.target.value })}
            />
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            data-testid="expense-submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-surface"
          >
            {editingId ? t.expenseSave : t.expenseAdd}
          </button>
          {editingId ? (
            <button
              type="button"
              data-testid="expense-cancel"
              onClick={cancelEdit}
              className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
            >
              {t.expenseCancel}
            </button>
          ) : null}
        </div>
      </form>

      <section
        aria-labelledby="expense-list-title"
        className="space-y-3 rounded-lg border border-border bg-surface-2 p-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="expense-list-title" className="text-lg font-semibold text-ink">
            {t.expenseListTitle}
          </h2>
          <p className="text-sm font-medium text-ink" data-testid="expense-total">
            {t.expenseTotal}: <span className="bidi-isolate">{formatMoney(totalMinor, currency, locale)}</span>
          </p>
        </div>

        {expenses.length === 0 ? (
          <p data-testid="expense-empty" className="rounded-lg border border-border bg-surface-2 p-6 text-center text-ink-muted">
            {t.expenseEmpty}
          </p>
        ) : (
          <ul className="space-y-2">
            {expenses.map((expense) => (
              <li
                key={expense.id}
                data-testid="expense-row"
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface p-3"
              >
                <div>
                  <p className="text-ink">{expense.description}</p>
                  <p className="text-sm text-ink-muted">
                    {categoryLabel(expense.category, t)} · {expense.date}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-ink">
                    <span className="bidi-isolate">{formatMoney(expense.amountMinor, currency, locale)}</span>
                  </span>
                  <button
                    type="button"
                    data-testid={`expense-action-edit-${expense.id}`}
                    onClick={() => startEdit(expense)}
                    className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
                  >
                    {t.invoiceEdit}
                  </button>
                  <button
                    type="button"
                    data-testid={`expense-action-delete-${expense.id}`}
                    onClick={() => handleDelete(expense.id)}
                    className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-accent transition-colors hover:bg-surface hover:text-primary"
                  >
                    {t.expenseDelete}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {categoryTotals.length > 0 ? (
        <section aria-labelledby="expense-categories-title" className="space-y-3 rounded-lg border border-border bg-surface-2 p-4">
          <h2 id="expense-categories-title" className="text-lg font-semibold text-ink">
            {t.expenseCategories}
          </h2>
          <ul className="space-y-2">
            {categoryTotals.map(([category, sum]) => (
              <li
                key={category}
                data-testid={`expense-category-total-${category}`}
                className="flex items-center justify-between text-sm text-ink"
              >
                <span>{categoryLabel(category, t)}</span>
                <span className="font-medium">
                  <span className="bidi-isolate">{formatMoney(sum, currency, locale)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </section>
  )
}
