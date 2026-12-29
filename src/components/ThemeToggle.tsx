import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'

type Theme = 'light' | 'dark'

const STORAGE_KEY = 'hisab.theme'

function readInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    // Ignore storage access errors.
  }
  return 'light'
}

export function ThemeToggle(): JSX.Element {
  const { t } = useI18n()
  const [theme, setTheme] = useState<Theme>(readInitialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      window.localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // Persistence is best-effort.
    }
  }, [theme])

  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <button
      type="button"
      onClick={() => setTheme(next)}
      aria-label={t.toggleTheme}
      title={t.toggleTheme}
      className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
    >
      {theme === 'dark' ? t.themeLight : t.themeDark}
    </button>
  )
}
