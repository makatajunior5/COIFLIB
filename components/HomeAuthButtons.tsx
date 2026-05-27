'use client'

import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'

export function HomeAuthButtons() {
  const { isAuthenticated, loading, logout } = useAuth()

  if (loading) {
    return (
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
        <div className="flex-1 h-14 rounded-2xl bg-ink-soft animate-pulse" />
        <div className="flex-1 h-14 rounded-2xl bg-ink-soft animate-pulse" />
      </div>
    )
  }

  if (isAuthenticated) {
    return (
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
        <Link
          href="/map"
          className="flex-1 gradient-gold text-ink font-semibold rounded-2xl py-4 text-center active:scale-95 transition-all glow-gold"
        >
          Continuer vers la carte →
        </Link>
        <button
          type="button"
          onClick={() => logout()}
          className="flex-1 glass border border-[var(--glass-border)] text-stone-300 font-medium rounded-2xl py-4 text-center hover:border-stone-500 transition-colors"
        >
          Se déconnecter
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
      <Link
        href="/register"
        className="flex-1 gradient-gold text-ink font-semibold rounded-2xl py-4 text-center active:scale-95 transition-all glow-gold"
      >
        Commencer gratuitement →
      </Link>
      <Link
        href="/login"
        className="flex-1 glass border border-[var(--glass-border)] text-stone-300 font-medium rounded-2xl py-4 text-center hover:border-stone-500 transition-colors"
      >
        J&apos;ai un compte
      </Link>
    </div>
  )
}
