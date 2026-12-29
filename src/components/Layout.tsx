import type { ReactNode } from 'react'
import { NavBar, type NavKey } from './NavBar'

export interface LayoutProps {
  children: ReactNode
  onNavigate?: (key: NavKey) => void
  active?: string | undefined
}

export function Layout({ children, onNavigate, active }: LayoutProps): JSX.Element {
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink">
      <NavBar onNavigate={onNavigate} active={active} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
      <footer className="border-t border-border bg-surface-2">
        <div className="mx-auto w-full max-w-6xl px-4 py-3 text-center text-xs text-ink-muted">
          <span className="bidi-isolate">Hisab Studio</span>
        </div>
      </footer>
    </div>
  )
}
