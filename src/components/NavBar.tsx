import { useI18n } from '../i18n'
import { ThemeToggle } from './ThemeToggle'
import { LangToggle } from './LangToggle'

export type NavKey = 'dashboard' | 'invoices' | 'expenses' | 'data'

const INACTIVE_NAV_CLASS =
  'rounded-md px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary'

const ACTIVE_NAV_CLASS =
  'rounded-md px-3 py-1.5 text-sm font-medium bg-surface text-primary ring-1 ring-primary transition-colors hover:bg-surface hover:text-primary focus-visible:ring-2'

export function NavBar({
  active,
  onNavigate,
}: {
  active?: string | undefined
  onNavigate?: ((key: NavKey) => void) | undefined
}): JSX.Element {
  const { t } = useI18n()

  const items: ReadonlyArray<{ key: NavKey; label: string }> = [
    { key: 'dashboard', label: t.navDashboard },
    { key: 'invoices', label: t.navInvoices },
    { key: 'expenses', label: t.navExpenses },
    { key: 'data', label: t.navData },
  ]

  return (
    <header className="border-b border-border bg-surface-2">
      <nav
        aria-label={t.appName}
        className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-2 px-4 py-3"
      >
        <span className="me-auto text-lg font-bold text-primary">{t.appName}</span>
        {items.map((item) => (
          <button
            key={item.key}
            type="button"
            data-nav={item.key}
            data-active={item.key === active ? 'true' : 'false'}
            aria-current={item.key === active ? 'page' : undefined}
            onClick={() => {
              if (onNavigate) onNavigate(item.key)
            }}
            className={item.key === active ? ACTIVE_NAV_CLASS : INACTIVE_NAV_CLASS}
          >
            {item.label}
          </button>
        ))}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <LangToggle />
        </div>
      </nav>
    </header>
  )
}
