// app/(auth)/register/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import type { UserRole } from '@/types'

const STEPS = ['Rôle', 'Identité', 'Sécurité']

export default function RegisterPage() {
  const { register } = useAuth()
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'client' as UserRole,
  })

  const nextStep = () => setStep((s) => Math.min(s + 1, STEPS.length - 1))
  const prevStep = () => setStep((s) => Math.max(s - 1, 0))

  const handleSubmit = async () => {
    setLoading(true)
    setError(null)

    const { error } = await register(form)
    if (error) {
      setError(
        error === 'password_mismatch'
          ? 'Les mots de passe ne correspondent pas.'
          : 'Une erreur est survenue. Cet email est peut-être déjà utilisé.'
      )
      setLoading(false)
    } else {
      router.push('/home')
    }
  }

  return (
    <div className="min-h-dvh bg-ink flex flex-col">
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-[var(--sage)] opacity-5 blur-3xl" />
        <div className="absolute bottom-0 right-0 w-64 h-64 rounded-full bg-[var(--gold)] opacity-5 blur-3xl" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-5 py-10 relative z-10">
        {/* Logo */}
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2">
            <span className="text-2xl">✂️</span>
            <span className="font-display text-2xl font-700 gradient-text-gold">CoifLib</span>
          </Link>
        </div>

        {/* Progress */}
        <div className="w-full max-w-sm mb-6">
          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2 flex-1">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                    i <= step
                      ? 'gradient-gold text-ink'
                      : 'bg-ink-soft text-stone-500 border border-[var(--glass-border)]'
                  }`}
                >
                  {i < step ? '✓' : i + 1}
                </div>
                {i < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-0.5 rounded transition-all ${
                      i < step ? 'bg-[var(--gold)]' : 'bg-ink-soft'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-1.5">
            {STEPS.map((s) => (
              <span key={s} className="text-xs text-stone-500">{s}</span>
            ))}
          </div>
        </div>

        {/* Card */}
        <div className="w-full max-w-sm glass rounded-3xl p-8">
          {/* Étape 0 : Rôle */}
          {step === 0 && (
            <div className="animate-fade-in">
              <h1 className="font-display text-2xl font-semibold text-cream mb-2">
                Qui êtes-vous ?
              </h1>
              <p className="text-stone-400 text-sm mb-8">
                Choisissez votre rôle sur la plateforme
              </p>

              <div className="space-y-3">
                {[
                  {
                    role: 'client' as UserRole,
                    icon: '💆',
                    title: 'Client',
                    desc: 'Je cherche un coiffeur bénévole près de moi',
                  },
                  {
                    role: 'hairdresser' as UserRole,
                    icon: '✂️',
                    title: 'Coiffeur·se',
                    desc: 'Je propose mes services gratuitement',
                  },
                ].map((option) => (
                  <button
                    key={option.role}
                    onClick={() => setForm({ ...form, role: option.role })}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${
                      form.role === option.role
                        ? 'glass-gold border-[var(--gold)]/40'
                        : 'bg-ink-soft border-[var(--glass-border)] hover:border-stone-600'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{option.icon}</span>
                      <div>
                        <p className="font-semibold text-cream">{option.title}</p>
                        <p className="text-xs text-stone-400 mt-0.5">{option.desc}</p>
                      </div>
                      {form.role === option.role && (
                        <div className="ml-auto w-5 h-5 rounded-full gradient-gold flex items-center justify-center">
                          <span className="text-ink text-xs">✓</span>
                        </div>
                      )}
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={nextStep}
                className="w-full gradient-gold text-ink font-semibold rounded-xl py-3.5 mt-8 active:scale-95 transition-all duration-150"
              >
                Continuer →
              </button>
            </div>
          )}

          {/* Étape 1 : Identité */}
          {step === 1 && (
            <div className="animate-fade-in">
              <h1 className="font-display text-2xl font-semibold text-cream mb-2">
                Votre identité
              </h1>
              <p className="text-stone-400 text-sm mb-8">
                Ces informations sont visibles des autres utilisateurs
              </p>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5 uppercase tracking-wide">Prénom</label>
                    <input
                      type="text"
                      required
                      value={form.firstname}
                      onChange={(e) => setForm({ ...form, firstname: e.target.value })}
                      className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors"
                      placeholder="Marie"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-stone-400 mb-1.5 uppercase tracking-wide">Nom</label>
                    <input
                      type="text"
                      required
                      value={form.lastname}
                      onChange={(e) => setForm({ ...form, lastname: e.target.value })}
                      className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors"
                      placeholder="Dupont"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-stone-400 mb-1.5 uppercase tracking-wide">Email</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors"
                    placeholder="vous@exemple.fr"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-8">
                <button
                  onClick={prevStep}
                  className="flex-1 bg-ink-soft border border-[var(--glass-border)] text-stone-300 font-semibold rounded-xl py-3.5 active:scale-95 transition-all"
                >
                  ← Retour
                </button>
                <button
                  onClick={nextStep}
                  disabled={!form.firstname || !form.lastname || !form.email}
                  className="flex-2 gradient-gold text-ink font-semibold rounded-xl py-3.5 px-8 disabled:opacity-40 active:scale-95 transition-all"
                >
                  Suivant →
                </button>
              </div>
            </div>
          )}

          {/* Étape 2 : Mot de passe */}
          {step === 2 && (
            <div className="animate-fade-in">
              <h1 className="font-display text-2xl font-semibold text-cream mb-2">
                Sécurisez votre compte
              </h1>
              <p className="text-stone-400 text-sm mb-8">
                Choisissez un mot de passe fort (8 caractères min.)
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-stone-400 mb-1.5 uppercase tracking-wide">
                    Mot de passe
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors"
                    placeholder="••••••••"
                  />
                </div>

                <div>
                  <label className="block text-xs text-stone-400 mb-1.5 uppercase tracking-wide">
                    Confirmer
                  </label>
                  <input
                    type="password"
                    required
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    className={`w-full bg-ink-soft border rounded-xl px-4 py-3 text-cream text-sm focus:outline-none transition-colors ${
                      form.confirmPassword && form.password !== form.confirmPassword
                        ? 'border-red-500'
                        : 'border-[var(--glass-border)] focus:border-[var(--gold)]'
                    }`}
                    placeholder="••••••••"
                  />
                  {form.confirmPassword && form.password !== form.confirmPassword && (
                    <p className="text-red-400 text-xs mt-1">Les mots de passe ne correspondent pas</p>
                  )}
                </div>
              </div>

              {error && (
                <div className="mt-4 p-3 glass rounded-xl border border-red-900/30">
                  <p className="text-red-400 text-sm text-center">{error}</p>
                </div>
              )}

              <div className="flex gap-3 mt-8">
                <button
                  onClick={prevStep}
                  className="flex-1 bg-ink-soft border border-[var(--glass-border)] text-stone-300 font-semibold rounded-xl py-3.5 active:scale-95 transition-all"
                >
                  ← Retour
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={
                    loading ||
                    !form.password ||
                    form.password !== form.confirmPassword ||
                    form.password.length < 8
                  }
                  className="flex-2 gradient-gold text-ink font-semibold rounded-xl py-3.5 px-6 disabled:opacity-40 active:scale-95 transition-all"
                >
                  {loading ? 'Création…' : "Créer mon compte 🎉"}
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="mt-6 text-sm text-stone-500">
          Déjà un compte ?{' '}
          <Link href="/login" className="text-[var(--gold)] hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  )
}
