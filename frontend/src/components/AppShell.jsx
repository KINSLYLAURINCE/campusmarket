import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useScroll, useSpring } from 'motion/react'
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
import HeroScene from './motion/HeroScene'
import { springs } from '../lib/motion-tokens'

const MEMBER_PREFIXES = ['/sell', '/my-listings', '/orders', '/wallet']

const links = [
  { to: '/', labelKey: 'shell.nav.board', icon: LayoutGrid, end: true },
  { to: '/sell', labelKey: 'shell.nav.sell', icon: PlusCircle },
  { to: '/my-listings', labelKey: 'shell.nav.myListings', icon: ClipboardList },
  { to: '/orders', labelKey: 'shell.nav.orders', icon: ShoppingBag },
  { to: '/wallet', labelKey: 'shell.nav.wallet', icon: Wallet },
]

function NavPill({ to, label, icon: Icon, end, solid }) {
  return (
    <NavLink
      to={to}
      end={end}
      aria-label={label}
      title={label}
      className={({ isActive }) =>
        `flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-bold transition-all duration-200 hover:-translate-y-0.5 ${
          isActive
            ? solid
              ? 'bg-ink text-chalk shadow-[0_8px_20px_-8px_rgba(20,32,31,0.7)]'
              : 'bg-gradient-to-r from-amber via-amber to-amber/80 text-ink shadow-[0_8px_24px_-8px_rgba(240,162,2,0.9)]'
            : solid
              ? 'text-ink/65 hover:bg-ink/5 hover:text-ink'
              : 'text-chalk/85 hover:bg-white/15 hover:text-chalk'
        }`
      }
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">{label}</span>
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
  const { user, wallet, logout, switchDemoRole, isAdmin } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { t } = useI18n()
  const headerRef = useRef(null)
  const [headerHeight, setHeaderHeight] = useState(68)
  const [scrolledPastHero, setScrolledPastHero] = useState(false)

  const pathname = location.pathname
  const immersive = !MEMBER_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  )
  const solid = !immersive || scrolledPastHero

  const { scrollYProgress } = useScroll()
  const smoothScrollProgress = useSpring(scrollYProgress, {
    stiffness: springs.gentle.stiffness,
    damping: springs.gentle.damping,
    mass: 0.4,
  })

  useEffect(() => {
    const header = headerRef.current
    if (!header) return undefined
    const measure = () => setHeaderHeight(header.offsetHeight)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(header)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!immersive) return undefined
    const onScroll = () => {
      setScrolledPastHero(window.scrollY > window.innerHeight * 0.72)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [immersive])

  const allLinks = [
    ...links.map((link) => ({ ...link, label: t(link.labelKey) })),
    ...(isAdmin
      ? [{ to: '/admin/overview', label: t('shell.nav.admin'), icon: ShieldCheck }]
      : []),
  ]
  const displayName = displayValue(user, 'name', 'name_key')

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="min-h-svh">
      {immersive && (
        <div aria-hidden="true" className="fixed inset-0 z-0 overflow-hidden bg-ink">
          <HeroScene progressRef={smoothScrollProgress} className="h-full w-full" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-ink/70 via-transparent to-ink/85" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(13,21,20,0.55)_100%)]" />
        </div>
      )}

      <header
        ref={headerRef}
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          solid
            ? 'border-b border-ink/10 bg-paper/92 text-ink shadow-[0_10px_30px_-18px_rgba(20,32,31,0.45)] backdrop-blur-md'
            : 'border-b border-white/10 bg-gradient-to-b from-ink/55 via-ink/30 to-ink/10 text-chalk backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2.5"
            aria-label={t('shell.homeAria')}
          >
            <span
              className={`flex h-11 items-center overflow-hidden rounded-2xl px-1.5 shadow-lg ring-1 backdrop-blur-md transition-all duration-300 group-hover:scale-105 group-hover:-rotate-2 ${
                solid
                  ? 'bg-white/80 ring-ink/10 shadow-ink/20'
                  : 'bg-chalk/15 ring-white/25 shadow-black/40'
              }`}
            >
              <img src="/iublogo.jpg" alt="CampusMarket" className="h-9 w-auto rounded-xl object-contain" />
            </span>
          </Link>

          <nav
            className="hidden min-w-0 flex-1 items-center justify-center lg:flex"
            aria-label={t('shell.nav.main')}
          >
            <div
              className={`flex items-center gap-1 rounded-full p-1 shadow-xl ring-1 backdrop-blur-xl transition-colors duration-300 ${
                solid ? 'bg-white/55 ring-ink/10' : 'bg-ink/35 ring-white/15'
              }`}
            >
              {allLinks.map((link) => (
                <NavPill key={link.to} {...link} solid={solid} />
              ))}
            </div>
          </nav>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            {isMockMode && user && (
              <label
                className={`hidden items-center gap-2 text-xs font-semibold xl:flex ${
                  solid ? 'text-ink/60' : 'text-chalk/75'
                }`}
              >
                {t('shell.demoRole')}
                <select
                  className={`field min-h-[38px] w-auto py-1 text-xs font-bold ${solid ? '' : 'border-chalk/30 bg-ink/40 text-chalk'}`}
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
                className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-colors duration-150 ${
                  solid
                    ? 'border border-ink/15 bg-chalk hover:border-amber'
                    : 'border border-chalk/35 bg-chalk/10 text-chalk backdrop-blur-md hover:border-amber'
                }`}
                aria-label={t('shell.walletBalance', { amount: formatMoney(wallet.balance_xaf) })}
              >
                <Wallet className={`h-4 w-4 ${solid ? 'text-blue' : 'text-amber'}`} aria-hidden="true" />
                <span className="font-mono tabular">{formatMoney(wallet.balance_xaf)}</span>
              </Link>
            )}

            {user ? (
              <>
                <span
                  className="hidden h-10 w-10 place-items-center rounded-full bg-blue text-xs font-bold text-white sm:grid"
                  title={displayName}
                >
                  {initials(displayName)}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className={`grid h-10 w-10 place-items-center rounded-full transition-colors duration-150 ${
                    solid
                      ? 'border border-ink/15 text-ink/70 hover:border-amber hover:text-ink'
                      : 'border border-chalk/35 text-chalk/85 backdrop-blur-md hover:border-amber hover:text-chalk'
                  }`}
                  aria-label={t('shell.signOut')}
                  title={t('shell.signOut')}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className={`btn min-h-[40px] px-3 text-xs ${solid ? 'btn-primary' : 'btn-amber'}`}
              >
                {t('shell.signIn')}
              </Link>
            )}
          </div>
        </div>
      </header>

      {!immersive && <div aria-hidden="true" style={{ height: headerHeight }} />}

      <main className="pb-28 lg:pb-12">
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-7 sm:py-9">{children}</div>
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
