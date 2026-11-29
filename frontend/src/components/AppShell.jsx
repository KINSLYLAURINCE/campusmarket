import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  LayoutGrid,
  PlusCircle,
  ShoppingBag,
  Wallet,
  ShieldCheck,
  LogOut,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { formatMoney, initials } from '../lib/format'
import { isMockMode } from '../lib/api'
import { displayValue, useI18n } from '../i18n/LocaleContext'
import LanguageSwitcher from './LanguageSwitcher'

const links = [
  { to: '/', labelKey: 'shell.nav.board', icon: LayoutGrid, end: true },
  { to: '/sell', labelKey: 'shell.nav.sell', icon: PlusCircle },
  { to: '/my-listings', labelKey: 'shell.nav.myListings', icon: ClipboardList },
  { to: '/orders', labelKey: 'shell.nav.orders', icon: ShoppingBag },
  { to: '/wallet', labelKey: 'shell.nav.wallet', icon: Wallet },
]

const navClass = ({ isActive }) =>
  `flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-bold transition-colors duration-150 ${
    isActive ? 'bg-ink text-chalk' : 'text-ink/60 hover:bg-ink/5 hover:text-ink'
  }`

function RailLink({ to, label, icon: Icon, end }) {
  return (
    <NavLink to={to} end={end} className={navClass} aria-label={label} title={label}>
      <Icon className="h-5 w-5" aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  )
}

function TabLink({ to, label, icon: Icon, end }) {
  return (
    <NavLink
      to={to}
      end={end}
      className="group relative flex min-h-[58px] flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-1 text-[10px] font-semibold transition-colors duration-150"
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
            {label}
          </span>
          {isActive && (
            <span className="absolute bottom-1 h-1 w-1 rounded-full bg-amber" aria-hidden="true" />
          )}
        </>
      )}
    </NavLink>
  )
}

export default function AppShell({ children }) {
  const { user, wallet, logout, switchDemoRole, isAdmin, isMember } = useAuth()
  const navigate = useNavigate()
  const { t } = useI18n()

  const visibleLinks = (isMember ? links : links.filter((link) => link.to === '/')).map((link) => ({
    ...link,
    label: t(link.labelKey),
  }))
  const allLinks = isAdmin
    ? [...visibleLinks, { to: '/admin/overview', label: t('shell.nav.admin'), icon: ShieldCheck }]
    : visibleLinks
  const displayName = displayValue(user, 'name', 'name_key')

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-svh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[86px] flex-col items-center border-r border-ink/10 bg-chalk/70 px-3 py-5 lg:flex">
        <Link to="/" className="rounded-xl" aria-label={t('shell.homeAria')}>
          <img src="/iublogo.jpg" alt="CampusMarket" className="h-12 w-12 rounded-xl object-cover" />
        </Link>
        <nav className="mt-10 flex w-full flex-1 flex-col gap-2" aria-label={t('shell.nav.main')}>
          {allLinks.map((link) => (
            <RailLink key={link.to} {...link} />
          ))}
        </nav>
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[60px] w-full flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold text-ink/60 transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
            aria-label={t('shell.signOut')}
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            {t('shell.signOut')}
          </button>
        )}
      </aside>

      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/92 backdrop-blur-md lg:ml-[86px]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/iublogo.jpg" alt="CampusMarket" className="h-10 w-auto rounded-lg object-contain sm:h-11" />
          </Link>

          <div className="flex items-center gap-2">
            {isMockMode && user && (
              <label className="hidden items-center gap-2 text-xs font-semibold text-ink/60 sm:flex">
                {t('shell.demoRole')}
                <select
                  className="field min-h-[38px] w-auto py-1 text-xs font-bold"
                  value={user.role}
                  onChange={(event) => switchDemoRole(event.target.value)}
                  aria-label={t('shell.switchDemoRole')}
                >
                  <option value="member">{t('shell.roleMember')}</option>
                  <option value="admin">{t('shell.roleAdmin')}</option>
                  <option value="guest">{t('shell.roleGuest')}</option>
                </select>
              </label>
            )}

            <LanguageSwitcher />

            {wallet && (
              <Link
                to="/wallet"
                className="flex items-center gap-2 rounded-full border border-ink/15 bg-chalk px-3 py-1.5 text-xs font-bold transition-colors duration-150 hover:border-amber"
                aria-label={t('shell.walletBalance', { amount: formatMoney(wallet.balance_xaf) })}
              >
                <Wallet className="h-4 w-4 text-blue" aria-hidden="true" />
                <span className="font-mono tabular">{formatMoney(wallet.balance_xaf)}</span>
              </Link>
            )}

            {user ? (
              <span className="hidden h-10 w-10 place-items-center rounded-full bg-blue text-xs font-bold text-white sm:grid" title={displayName}>
                {initials(displayName)}
              </span>
            ) : (
              <Link to="/login" className="btn btn-primary min-h-[40px] px-3 text-xs">
                {t('shell.signIn')}
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="pb-28 lg:ml-[86px] lg:pb-12">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:py-9">{children}</div>
      </main>

      <nav
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] lg:hidden"
        aria-label={t('shell.nav.mobile')}
      >
        <div className="pointer-events-auto mx-auto flex max-w-md items-stretch gap-1 rounded-[28px] border border-ink/10 bg-paper/95 p-1.5 shadow-[0_10px_35px_rgba(20,32,31,0.16)] backdrop-blur-xl">
          {allLinks.map((link) => (
            <TabLink key={link.to} {...link} />
          ))}
        </div>
      </nav>
    </div>
  )
}
