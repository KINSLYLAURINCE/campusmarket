import { useI18n } from '../i18n/LocaleContext'

export default function LanguageSwitcher() {
  const { locale, setLocale, t } = useI18n()

  return (
    <div
      className="inline-flex items-center rounded-full border border-ink/15 bg-chalk p-0.5"
      role="group"
      aria-label={t('shell.language')}
    >
      {['en', 'fr'].map((code) => {
        const active = locale === code
        const label = code === 'en' ? t('shell.english') : t('shell.french')
        const languageName = code === 'en' ? 'English' : 'Français'
        return (
          <button
            key={code}
            type="button"
            onClick={() => setLocale(code)}
            className={`min-h-[34px] min-w-[42px] rounded-full px-2 text-xs font-bold transition-colors duration-150 ${
              active ? 'bg-ink text-chalk' : 'text-ink/65 hover:text-ink'
            }`}
            aria-pressed={active}
            aria-label={t('shell.switchLanguage', { language: languageName })}
            title={t('shell.switchLanguage', { language: languageName })}
          >
            {label}
          </button>
        )
      })}
    </div>
  )
}
