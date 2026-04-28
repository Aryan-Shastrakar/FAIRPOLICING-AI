import { useEffect, useMemo, useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  Download,
  FileText,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Scale,
  X,
} from 'lucide-react'
import { logout } from '../auth'

type SidebarItem = {
  label: string
  to: string
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
}

export default function SidebarNav() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = useNavigate()

  const items = useMemo<SidebarItem[]>(() => {
    return [
      { label: 'Dashboard', to: '/dashboard', Icon: LayoutDashboard },
      { label: 'Run Bias Audit', to: '/audit', Icon: Scale },
      { label: 'Station Heatmap', to: '/heatmap', Icon: MapPin },
      { label: 'Export PDF Reports', to: '/reports', Icon: FileText },
    ]
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    navigate('/login', { replace: true })
  }

  const SidebarBody = (
    <div className="h-full w-64 bg-blue-950 text-white border-r border-blue-900 flex flex-col">
      <div className="h-14 px-4 flex items-center gap-3 border-b border-blue-900">
        <div className="h-9 w-9 rounded-sm bg-white/10 border border-white/20 flex items-center justify-center">
          <span className="text-[10px] leading-tight text-center font-semibold">
            Emblem
          </span>
        </div>
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-wide">
            FairPolicing AI
          </div>
          <div className="text-[11px] text-white/70">Internal Portal</div>
        </div>
      </div>

      <nav className="p-2">
        <div className="px-3 py-2 text-xs uppercase tracking-wider text-white/70">
          Navigation
        </div>

        <ul className="space-y-1">
          {items.map(({ label, to, Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === '/dashboard'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  [
                    'w-full text-left px-3 py-2 text-sm flex items-center gap-2',
                    'border-l-4 rounded-none',
                    'focus:outline-none focus:ring-2 focus:ring-white/30',
                    isActive
                      ? 'bg-white/10 border-orange-500'
                      : 'border-transparent hover:bg-white/5',
                  ].join(' ')
                }
              >
                <Icon className="h-4 w-4 text-white/80" aria-hidden />
                <span className="flex-1">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-auto p-3 border-t border-white/10">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full px-3 py-2 text-sm flex items-center gap-2 border border-white/20 bg-white/5 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/30"
        >
          <LogOut className="h-4 w-4 text-white/80" aria-hidden />
          Logout
        </button>

        <div className="mt-3 text-[11px] text-white/70 leading-relaxed">
          <div className="flex items-center justify-between">
            <span>Session</span>
            <span className="inline-flex items-center gap-2">
              <span className="inline-block h-2 w-2 rounded-full bg-[#138808]" />
              Active
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between">
            <span>Quick Export</span>
            <span className="inline-flex items-center gap-1 text-white/80">
              <Download className="h-3.5 w-3.5" aria-hidden /> PDF
            </span>
          </div>
        </div>
      </div>
    </div>
  )

  return (
    <>
      <div className="md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="h-10 w-10 inline-flex items-center justify-center border border-gray-300 bg-white text-gray-900 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <div className="hidden md:block">{SidebarBody}</div>

      {mobileOpen ? (
        <div className="md:hidden fixed inset-0 z-50">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute left-0 top-0 bottom-0">
            <div className="relative h-full">
              <div className="absolute right-2 top-2 z-10">
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="h-10 w-10 inline-flex items-center justify-center border border-white/20 bg-white/10 text-white hover:bg-white/15 focus:outline-none focus:ring-2 focus:ring-white/30"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </div>
              {SidebarBody}
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}
