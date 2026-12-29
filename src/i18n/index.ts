import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { ar, type Dictionary } from './ar'
import { en } from './en'

export type Lang = 'ar' | 'en'
export type Dir = 'rtl' | 'ltr'

const DICTIONARIES: Record<Lang, Dictionary> = { ar, en }
const STORAGE_KEY = 'hisab.lang'
const DEFAULT_LANG: Lang = 'ar'

const dirFor = (lang: Lang): Dir => (lang === 'ar' ? 'rtl' : 'ltr')

export interface I18nValue {
  lang: Lang
  dir: Dir
  t: Dictionary
  setLang: (lang: Lang) => void
  toggleLang: () => void
}

const I18nContext = createContext<I18nValue | null>(null)

function readInitialLang(): Lang {
  if (typeof window === 'undefined') return DEFAULT_LANG
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === 'ar' || stored === 'en') return stored
  } catch {
    // Ignore storage access errors (private mode / disabled storage).
  }
  return DEFAULT_LANG
}

export function I18nProvider({ children }: { children: ReactNode }): JSX.Element {
  const [lang, setLang] = useState<Lang>(readInitialLang)

  useEffect(() => {
    const root = document.documentElement
    root.setAttribute('lang', lang)
    root.setAttribute('dir', dirFor(lang))
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Persistence is best-effort.
    }
  }, [lang])

  const value = useMemo<I18nValue>(
    () => ({
      lang,
      dir: dirFor(lang),
      t: DICTIONARIES[lang],
      setLang,
      toggleLang: () => setLang((prev) => (prev === 'ar' ? 'en' : 'ar')),
    }),
    [lang],
  )

  return createElement(I18nContext.Provider, { value }, children)
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    throw new Error('useI18n must be used within an I18nProvider')
  }
  return ctx
}
