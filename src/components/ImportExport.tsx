import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { useI18n } from '../i18n'
import { exportDataJson, importDataJson } from '../lib/json'
import { exportInvoicesCsv } from '../lib/csv'
import type { AppData } from '../lib/types'

export interface ImportExportProps {
  data: AppData
  onImport: (data: AppData) => void
}

type ToastKind = 'ok' | 'err'

interface ToastState {
  kind: ToastKind
  text: string
}

function todayStamp(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

export function ImportExport({ data, onImport }: ImportExportProps): JSX.Element {
  const { t } = useI18n()
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 4000)
    return () => clearTimeout(timer)
  }, [toast])

  function showToast(kind: ToastKind, text: string): void {
    setToast({ kind, text })
  }

  function handleExportJson(): void {
    const blob = new Blob([exportDataJson(data)], { type: 'application/json' })
    downloadBlob(blob, `hisab-studio-backup-${todayStamp()}.json`)
    showToast('ok', t.importExportExported)
  }

  function handleExportCsv(): void {
    const blob = new Blob([exportInvoicesCsv(data.invoices)], { type: 'text/csv;charset=utf-8' })
    downloadBlob(blob, `hisab-studio-invoices-${todayStamp()}.csv`)
    showToast('ok', t.importExportExported)
  }

  function handleImportClick(): void {
    fileRef.current?.click()
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>): void {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : ''
      const result = importDataJson(text)
      if (result.ok) {
        onImport(result.data)
        showToast('ok', t.importExportSuccess)
      } else {
        showToast('err', t.importExportError)
      }
    }
    reader.readAsText(file)
  }

  return (
    <section
      id="import-export"
      data-testid="import-export"
      aria-labelledby="import-export-title"
      className="space-y-6"
    >
      <h1 id="import-export-title" className="text-2xl font-bold text-ink">
        {t.importExportTitle}
      </h1>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          data-testid="import-export-json"
          onClick={handleExportJson}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
        >
          {t.importExportExportJson}
        </button>
        <button
          type="button"
          data-testid="import-export-csv"
          onClick={handleExportCsv}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
        >
          {t.importExportExportCsv}
        </button>
        <button
          type="button"
          data-testid="import-export-import"
          onClick={handleImportClick}
          className="rounded-md border border-border px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
        >
          {t.importExportImport}
        </button>
        <input
          ref={fileRef}
          id="import-export-file"
          data-testid="import-export-file"
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={handleFileChange}
        />
      </div>
      {toast ? (
        <p
          role={toast.kind === 'ok' ? 'status' : 'alert'}
          data-testid="import-export-toast"
          className={
            toast.kind === 'ok'
              ? 'rounded-md border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-800 dark:border-green-700 dark:bg-green-900 dark:text-green-200'
              : 'rounded-md border border-accent bg-accent/10 px-3 py-2 text-sm text-accent'
          }
        >
          {toast.text}
        </p>
      ) : null}
    </section>
  )
}
