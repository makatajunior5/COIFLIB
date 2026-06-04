// app/(main)/layout.tsx
'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

const NAV_ITEMS_CLIENT = [
  { href: '/home', icon: '🏠', label: 'Accueil' },
  { href: '/map', icon: '🗺️', label: 'Carte' },
  { href: '/bookings', icon: '📅', label: 'Réservations' },
  { href: '/profile', icon: '👤', label: 'Profil' },
]

const NAV_ITEMS_HAIRDRESSER = [
  { href: '/home', icon: '🏠', label: 'Accueil' },
  { href: '/map', icon: '🗺️', label: 'Carte' },
  { href: '/dashboard', icon: '📋', label: 'Dashboard' },
  { href: '/bookings', icon: '📅', label: 'Bookings' },
  { href: '/profile', icon: '👤', label: 'Profil' },
]

function LoadingShell() {
  return (
    <div className="min-h-dvh bg-ink flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-full border-2 border-[var(--gold)] border-t-transparent animate-spin" />
        <p className="text-stone-500 text-sm">Chargement…</p>
      </div>
    </div>
  )
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { profile } = useAuth()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const navItems = profile?.role === 'hairdresser' ? NAV_ITEMS_HAIRDRESSER : NAV_ITEMS_CLIENT

  // Hydratation client uniquement — ne pas bloquer sur l'auth (évite chargement infini)
  if (!mounted) {
    return <LoadingShell />
  }

  return (
    <div className="min-h-dvh h-dvh bg-ink flex overflow-hidden">
      {/* SIDEBAR — Desktop uniquement */}
      <aside className="hidden lg:flex flex-col w-64 fixed inset-y-0 left-0 glass-dark border-r border-[var(--glass-border)] z-40 safe-top">
        {/* Logo */}
        <div className="flex items-center gap-2 px-6 py-6">
          <span className="text-2xl">✂️</span>
          <span className="font-display text-xl font-700 gradient-text-gold">CoifLib</span>
        </div>

        {/* User info */}
        {profile && (
          <div className="px-4 mb-6">
            <div className="glass rounded-2xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-ink-soft flex-shrink-0">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-lg">
                    {profile.firstname[0]}
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-cream text-sm truncate">
                  {profile.firstname} {profile.lastname}
                </p>
                <p className="text-xs text-stone-500 capitalize">{profile.role}</p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  active
                    ? 'glass-gold border border-[var(--gold)]/20 text-[var(--gold-light)]'
                    : 'text-stone-400 hover:text-cream hover:bg-ink-soft'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                <span className={`text-sm font-medium ${active ? 'text-cream' : ''}`}>
                  {item.label}
                </span>
                {active && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[var(--gold)]" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Version */}
        <div className="px-6 py-4">
          <p className="text-xs text-stone-600">CoifLib v1.0 · Gratuit</p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-h-0 h-dvh w-full overflow-hidden lg:ml-64">
        {children}
      </main>

      {/* BOTTOM NAV — Mobile uniquement */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 glass-dark border-t border-[var(--glass-border)] z-40 safe-bottom">
        <div className="flex items-center">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex-1 flex flex-col items-center gap-1 py-3 transition-all ${
                  active ? 'text-[var(--gold-light)]' : 'text-stone-500'
                }`}
              >
                <span className={`text-xl transition-transform ${active ? 'scale-110' : ''}`}>
                  {item.icon}
                </span>
                <span className={`text-[10px] font-medium ${active ? 'text-[var(--gold-light)]' : ''}`}>
                  {item.label}
                </span>
                {active && (
                  <div className="absolute bottom-0 w-8 h-0.5 bg-[var(--gold)] rounded-t-full" />
                )}
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
