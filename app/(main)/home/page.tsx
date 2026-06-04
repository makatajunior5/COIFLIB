'use client'

import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { getSupabaseClient } from '@/lib/supabase/client'

export default function HomePage() {
  const { profile, loading, refreshProfile } = useAuth()

  const toggleOnline = async () => {
    if (!profile || profile.role !== 'hairdresser') return
    const supabase = getSupabaseClient()
    await supabase
      .from('users')
      .update({ is_online: !profile.is_online })
      .eq('id', profile.id)
    await refreshProfile()
  }

  if (loading || !profile) {
    return (
      <div className="flex-1 flex items-center justify-center pb-24">
        <div className="w-10 h-10 rounded-full border-2 border-[var(--gold)] border-t-transparent animate-spin" />
      </div>
    )
  }

  const isHairdresser = profile.role === 'hairdresser'

  const actions = isHairdresser
    ? [
        { href: '/map', icon: '🗺️', title: 'Voir la carte', desc: 'Votre position et les demandes' },
        { href: '/dashboard', icon: '📋', title: 'Dashboard', desc: 'Créneaux et demandes reçues' },
        { href: '/bookings', icon: '📅', title: 'Réservations', desc: 'Suivre vos rendez-vous' },
        { href: '/profile', icon: '👤', title: 'Mon profil', desc: 'Bio, spécialités, photo' },
      ]
    : [
        { href: '/map', icon: '🗺️', title: 'Trouver un coiffeur', desc: 'Carte interactive autour de vous' },
        { href: '/bookings', icon: '📅', title: 'Mes réservations', desc: 'Demandes en cours et passées' },
        { href: '/profile', icon: '👤', title: 'Mon profil', desc: 'Vos informations personnelles' },
      ]

  return (
    <div className="flex-1 overflow-y-auto pb-24 lg:pb-8">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="mb-8">
          <p className="text-stone-500 text-sm mb-1">Bienvenue sur CoifLib</p>
          <h1 className="font-display text-3xl font-bold text-cream">
            Bonjour, {profile.firstname} 👋
          </h1>
          <p className="text-stone-400 text-sm mt-2 leading-relaxed">
            {isHairdresser
              ? 'Proposez vos services gratuitement et gérez vos créneaux.'
              : 'Trouvez une coiffeuse ou un coiffeur bénévole près de chez vous.'}
          </p>
        </div>

        {isHairdresser && (
          <button
            onClick={toggleOnline}
            className={`w-full mb-6 p-4 rounded-2xl border transition-all flex items-center justify-between ${
              profile.is_online
                ? 'bg-green-500/10 border-green-500/30'
                : 'glass border-[var(--glass-border)]'
            }`}
          >
            <div className="text-left">
              <p className="text-cream font-medium text-sm">Statut en ligne</p>
              <p className="text-stone-500 text-xs mt-0.5">
                {profile.is_online ? 'Visible sur la carte' : 'Invisible pour les clients'}
              </p>
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1.5 rounded-full ${
                profile.is_online
                  ? 'bg-green-500/20 text-green-400'
                  : 'bg-stone-800 text-stone-500'
              }`}
            >
              {profile.is_online ? '🟢 En ligne' : '⚫ Hors ligne'}
            </span>
          </button>
        )}

        <div className="space-y-3">
          {actions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-4 glass rounded-2xl p-4 border border-[var(--glass-border)] hover:border-[var(--gold)]/30 transition-all active:scale-[0.98]"
            >
              <span className="text-2xl w-10 text-center">{action.icon}</span>
              <div className="flex-1 min-w-0">
                <p className="text-cream font-semibold text-sm">{action.title}</p>
                <p className="text-stone-500 text-xs mt-0.5">{action.desc}</p>
              </div>
              <span className="text-stone-600">→</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
