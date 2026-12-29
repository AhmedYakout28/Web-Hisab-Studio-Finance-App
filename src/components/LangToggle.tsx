import { useI18n } from '../i18n'

export function LangToggle(): JSX.Element {
  const { lang, toggleLang, t } = useI18n()

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={t.language}
      title={t.language}
      className="rounded-md border border-border px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-surface hover:text-primary"
    >
      {lang === 'ar' ? 'EN' : 'العربية'}
    </button>
  )
}
