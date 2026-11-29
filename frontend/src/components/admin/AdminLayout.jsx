import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  Flag,
  LayoutGrid,
  LogOut,
  MessageSquare,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { initials } from '../../lib/format'
import { isMockMode } from '../../lib/api'
import { displayValue, useI18n } from '../../i18n/LocaleContext'
import LanguageSwitcher from '../../components/LanguageSwitcher'
import AdminNav from './AdminNav'

const adminLinks = [
  { to: '/admin/overview', labelKey: 'adminShell.nav.overview', icon: LayoutGrid },
  { to: '/admin/users', labelKey: 'adminShell.nav.users', icon: Users },
  { to: '/admin/listings', labelKey: 'adminShell.nav.listings', icon: ClipboardList },
  { to: '/admin/reports', labelKey: 'adminShell.nav.reports', icon: Flag },
  { to: '/admin/comments', labelKey: 'adminShell.nav.comments', icon: MessageSquare },
  { to: '/admin/orders', labelKey: 'adminShell.nav.orders', icon: ShoppingBag },
  { to: '/admin/wallets', labelKey: 'adminShell.nav.wallets', icon: Wallet },
  {
    to: '/admin/audit-logs',
    labelKey: 'adminShell.nav.auditLog',
    shortLabelKey: 'adminShell.nav.auditShort',
    icon: ScrollText,
  },
]

const navClass = ({ isActive }) =>
  `flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-[11px] font-bold transition-colors duration-150 ${
    isActive ? 'bg-ink text-chalk' : 'text-ink/60 hover:bg-ink/5 hover:text-ink'
  }`

function RailLink({ to, label, icon: Icon }) {
  return (
    <NavLink to={to} className={navClass} aria-label={label} title={label}>
      <Icon className="h-5 w-5" aria-hidden="true" />
      <span>{label}</span>
    </NavLink>
  )
}

export default function AdminLayout() {
  const { user, logout, switchDemoRole } = useAuth()
  const { t } = useI18n()
  const navigate = useNavigate()

  const links = adminLinks.map((link) => ({
    ...link,
    label: t(link.labelKey),
    shortLabel: t(link.shortLabelKey ?? link.labelKey),
  }))
  const displayName = displayValue(user, 'name', 'name_key')

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-svh">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[86px] flex-col items-center border-r border-ink/10 bg-chalk/70 px-3 py-5 lg:flex">
        <Link to="/admin/overview" className="rounded-xl" aria-label={t('adminShell.nav.homeAria')}>
          <img src="/iublogo.jpg" alt="CampusMarket" className="h-12 w-12 rounded-xl object-cover" />
        </Link>
        <nav
          className="rail-scroll mt-10 flex min-h-0 w-full flex-1 flex-col gap-2 overflow-y-auto overscroll-contain pb-2 pr-1"
          aria-label={t('adminShell.nav.sectionsAria')}
        >
          {links.map((link) => (
            <RailLink key={link.to} {...link} />
          ))}
        </nav>
        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[60px] w-full flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold text-ink/60 transition-colors duration-150 hover:bg-ink/5 hover:text-ink"
            aria-label={t('adminShell.signOut')}
          >
            <LogOut className="h-5 w-5" aria-hidden="true" />
            {t('adminShell.signOut')}
          </button>
        )}
      </aside>

      <header className="sticky top-0 z-30 border-b border-ink/10 bg-paper/92 backdrop-blur-md lg:ml-[86px]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/admin/overview" className="flex items-center gap-2.5">
            <img src="/iublogo.jpg" alt="CampusMarket" className="h-10 w-auto rounded-lg object-contain sm:h-11" />
            <span className="hidden items-center gap-1.5 rounded-full border border-ink/10 bg-chalk px-3 py-1 text-xs font-bold text-ink/70 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {t('adminShell.console')}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {isMockMode && user && (
              <label className="hidden items-center gap-2 text-xs font-semibold text-ink/60 sm:flex">
                {t('adminShell.demoRole')}
                <select
                  className="field min-h-[38px] w-auto py-1 text-xs font-bold"
                  value={user.role}
                  onChange={(event) => switchDemoRole(event.target.value)}
                  aria-label={t('adminShell.switchDemoRole')}
                >
                  <option value="member">{t('adminShell.roleMember')}</option>
                  <option value="admin">{t('adminShell.roleAdmin')}</option>
                  <option value="guest">{t('adminShell.roleGuest')}</option>
                </select>
              </label>
            )}

            <LanguageSwitcher />

            {user && (
              <span
                className="hidden h-10 w-10 place-items-center rounded-full bg-blue text-xs font-bold text-white sm:grid"
                title={displayName}
              >
                {initials(displayName)}
              </span>
            )}

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="btn border border-ink/15 px-3 text-xs lg:hidden"
                aria-label={t('adminShell.signOut')}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="pb-28 lg:ml-[86px] lg:pb-12">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:py-9">
          <Outlet />
        </div>
      </main>

      <AdminNav links={links} />
    </div>
  )
}
