import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  Camera,
  FileText,
  History,
  Info,
  LayoutDashboard,
  Menu,
  Moon,
  Sprout,
  Sun,
  X,
} from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'
import { cn } from '@/utils/cn'

const NAV_ITEMS = [
  { to: '/', label: 'Field Dashboard', icon: LayoutDashboard },
  { to: '/scanner', label: '3-Step Leaf Triage', icon: Camera },
  { to: '/history', label: 'Farm Log', icon: History },
  { to: '/analytics', label: 'Outbreak Analytics', icon: BarChart3 },
  { to: '/reports', label: 'Field Reports', icon: FileText },
  { to: '/about', label: 'Crop Knowledge Base', icon: Info },
]

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { theme, toggleTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-6 flex items-center gap-3 px-2 py-1">
          <div
            style={{ background: 'var(--hero-gradient)' }}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-md shadow-emerald-900/15"
          >
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-[var(--text-primary)]">
              PlantGuard AI
            </p>
            <p className="text-[11px] font-medium text-[var(--accent-primary)]">
              Leaf Pathology Studio
            </p>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  isActive
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] shadow-xs'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]'
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-secondary)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-tertiary)]"
        >
          <span>{theme === 'dark' ? 'Violet Dark Mode' : 'Lavender Light Mode'}</span>
          {theme === 'dark' ? <Sun className="h-4 w-4 text-purple-300" /> : <Moon className="h-4 w-4 text-purple-600" />}
        </button>
        <p className="px-1 text-[11px] leading-relaxed text-[var(--text-muted)]">
          Visual AI leaf screening across 14 crops &amp; 38 classes. Consult an agronomist before chemical sprays.
        </p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--bg-secondary)] text-[var(--text-primary)]">
      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 px-4 py-3 backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-2.5">
          <div
            style={{ background: 'var(--hero-gradient)' }}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
          >
            <Sprout className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold">PlantGuard AI</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="rounded-lg border border-[var(--border-subtle)] p-2 text-[var(--text-secondary)]"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-purple-950/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-64 border-r border-[var(--border-subtle)] bg-[var(--bg-primary)]">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-primary)] lg:block">
          {navContent}
        </aside>
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
