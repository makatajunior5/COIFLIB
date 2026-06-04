// app/(auth)/login/page.tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getSupabaseClient } from '@/lib/supabase/client'

function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ''
  return (
    url.includes('.supabase.co') &&
    !url.includes('VOTRE_PROJECT') &&
    key.length > 80 &&
    !key.includes('...')
  )
}

export default function LoginPage() {
  const { login } = useAuth()
  const router = useRouter()
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [supabaseReady, setSupabaseReady] = useState(false)

  useEffect(() => {
    setMounted(true)
    setSupabaseReady(isSupabaseConfigured())

    const reconnect =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('reconnect') === '1'
    if (reconnect) {
      getSupabaseClient().auth.signOut()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (!supabaseReady) {
      setError(
        'Supabase n’est pas configuré. Remplis .env.local avec ton URL et ta clé anon, puis redémarre npm run dev.'
      )
      setLoading(false)
      return
    }

    const { error } = await login(form)
    if (error) {
      setError(
        error.includes('Invalid API key') || error.includes('fetch')
          ? 'Clés Supabase invalides. Vérifie .env.local et redémarre le serveur.'
          : 'Email ou mot de passe incorrect. Crée le compte dans Supabase (Authentication → Users) ou via S’inscrire.'
      )
      setLoading(false)
    } else {
      router.push('/home')
    }
  }

  return (
    <div className="min-h-dvh bg-ink flex flex-col">
      {/* Background decoration */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 rounded-full bg-[var(--gold)] opacity-5 blur-3xl" />
        <div className="absolute -bottom-20 -left-20 w-64 h-64 rounded-full bg-[var(--sage)] opacity-5 blur-3xl" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 relative z-10">
        {/* Logo */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 mb-3">
            <span className="text-3xl">✂️</span>
            <span className="font-display text-3xl font-700 gradient-text-gold">CoifLib</span>
          </div>
          <p className="text-stone-400 text-sm font-dm">Coiffure bénévole de proximité</p>
        </div>

        {/* Card */}
        <div className="w-full max-w-sm glass rounded-3xl p-8">
          <h1 className="font-display text-2xl font-semibold text-cream mb-2">
            Bon retour 👋
          </h1>
          <p className="text-stone-400 text-sm mb-8">
            Connectez-vous pour continuer
          </p>

          {mounted && !supabaseReady && (
            <div className="glass rounded-xl p-3 border border-amber-900/40 mb-4 animate-fade-in">
              <p className="text-amber-300 text-sm text-center">
                Configure <code className="text-xs">.env.local</code> avec tes clés Supabase, puis redémarre{' '}
                <code className="text-xs">npm run dev</code>.
              </p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-stone-400 mb-1.5 tracking-wide uppercase">
                Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream placeholder-stone-600 focus:outline-none focus:border-[var(--gold)] transition-colors text-sm"
                placeholder="vous@exemple.fr"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-400 mb-1.5 tracking-wide uppercase">
                Mot de passe
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream placeholder-stone-600 focus:outline-none focus:border-[var(--gold)] transition-colors text-sm"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="glass rounded-xl p-3 border border-red-900/30 animate-fade-in">
                <p className="text-red-400 text-sm text-center">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full gradient-gold text-ink font-semibold rounded-xl py-3.5 mt-2 transition-opacity disabled:opacity-50 active:scale-95 transition-all duration-150"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Connexion…
                </span>
              ) : (
                'Se connecter'
              )}
            </button>
          </form>

          {/* Demo credentials */}
          <div className="mt-6 p-3 bg-ink-soft rounded-xl border border-[var(--glass-border)]">
            <p className="text-xs text-stone-500 text-center mb-2 font-medium">Comptes de démonstration</p>
            <div className="space-y-1">
              {[
                { email: 'amina@test.com', role: 'Coiffeuse' },
                { email: 'client@test.com', role: 'Client' },
              ].map((c) => (
                <button
                  key={c.email}
                  onClick={() => setForm({ email: c.email, password: 'Test1234!' })}
                  className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-[var(--glass)] transition-colors group"
                >
                  <span className="text-xs text-[var(--gold)] font-medium">{c.role}</span>
                  <span className="text-xs text-stone-500 ml-2">{c.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm text-stone-500">
          Pas encore de compte ?{' '}
          <Link href="/register" className="text-[var(--gold)] hover:underline">
            S'inscrire gratuitement
          </Link>
        </p>
      </div>
    </div>
  )
}
