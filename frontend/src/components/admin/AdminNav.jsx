import { NavLink } from 'react-router-dom'
import { useI18n } from '../../i18n/LocaleContext'

function MobileAdminLink({ to, shortLabel, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      className="group relative flex min-h-[58px] min-w-[64px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[10px] font-semibold transition-colors duration-150"
      aria-label={label}
    >
      {({ isActive }) => (
        <>
          <span
            className={`grid h-8 w-11 place-items-center rounded-xl transition-all duration-150 ${
              isActive
                ? 'bg-ink text-chalk shadow-[0_4px_12px_rgba(20,32,31,0.18)]'
                : 'text-ink/45 group-hover:bg-ink/5 group-hover:text-ink'
            }`}
          >
            <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
          </span>
          <span className={isActive ? 'font-bold text-ink' : 'text-ink/50 group-hover:text-ink'}>
            {shortLabel}
          </span>
          {isActive && (
            <span className="absolute bottom-1 h-1 w-1 rounded-full bg-amber" aria-hidden="true" />
          )}
        </>
      )}
    </NavLink>
  )
}

export default function AdminNav({ links }) {
  const { t } = useI18n()

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] lg:hidden"
      aria-label={t('adminShell.nav.mobileAria')}
    >
      <div className="pointer-events-auto mx-auto flex max-w-md items-stretch gap-1 overflow-x-auto rounded-[28px] border border-ink/10 bg-paper/95 p-1.5 shadow-[0_10px_35px_rgba(20,32,31,0.16)] backdrop-blur-xl">
        {links.map((link) => (
          <MobileAdminLink key={link.to} {...link} />
        ))}
      </div>
    </nav>
  )
}
