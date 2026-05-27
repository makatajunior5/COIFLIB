// app/(main)/bookings/page.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useBookings } from '@/hooks/index'

const STATUS_TABS = [
  { key: 'all', label: 'Toutes' },
  { key: 'pending', label: 'En attente' },
  { key: 'accepted', label: 'Confirmées' },
  { key: 'past', label: 'Passées' },
]

export default function BookingsPage() {
  const { profile } = useAuth()
  const { bookings, loading, updateBookingStatus } = useBookings(
    profile?.id,
    profile?.role ?? 'client'
  )
  const [activeTab, setActiveTab] = useState('all')

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'all') return true
    if (activeTab === 'past') return ['declined', 'cancelled', 'completed'].includes(b.status)
    return b.status === activeTab
  })

  const formatSlot = (start?: string, end?: string) => {
    if (!start) return { day: '—', time: '—' }
    const s = new Date(start)
    const e = end ? new Date(end) : null
    return {
      day: s.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
      time: `${s.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}${e ? ` – ${e.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}`,
    }
  }

  const statusBadge = (status: string) => {
    const map: Record<string, { emoji: string; label: string; cls: string }> = {
      pending: { emoji: '⏳', label: 'En attente', cls: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20' },
      accepted: { emoji: '✅', label: 'Confirmée', cls: 'bg-green-500/15 text-green-400 border-green-500/20' },
      declined: { emoji: '✗', label: 'Refusée', cls: 'bg-red-500/15 text-red-400 border-red-500/20' },
      cancelled: { emoji: '↩', label: 'Annulée', cls: 'bg-stone-700 text-stone-400 border-stone-600' },
      completed: { emoji: '🎉', label: 'Terminée', cls: 'bg-[var(--gold)]/15 text-[var(--gold-light)] border-[var(--gold)]/20' },
    }
    const s = map[status] ?? { emoji: '?', label: status, cls: 'bg-stone-700 text-stone-400' }
    return (
      <span className={`inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border ${s.cls}`}>
        {s.emoji} {s.label}
      </span>
    )
  }

  const isHairdresser = profile?.role === 'hairdresser'

  return (
    <div className="flex-1 pb-24 lg:pb-8 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="font-display text-3xl font-semibold text-cream mb-1">
            Mes réservations
          </h1>
          <p className="text-stone-400 text-sm">
            {isHairdresser
              ? 'Gérez les demandes de vos clients'
              : 'Suivez vos demandes de coiffure'}
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-6 scrollbar-hide">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all border ${
                activeTab === tab.key
                  ? 'gradient-gold text-ink border-transparent'
                  : 'glass-dark border-[var(--glass-border)] text-stone-400 hover:text-cream'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Bookings list */}
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 skeleton rounded-3xl" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-5xl mb-4 animate-float">
              {activeTab === 'pending' ? '⏳' : activeTab === 'accepted' ? '✅' : '📭'}
            </div>
            <p className="text-stone-300 font-medium mb-2">Aucune réservation</p>
            <p className="text-stone-500 text-sm max-w-xs">
              {activeTab === 'all' && !isHairdresser
                ? 'Explorez la carte pour trouver un coiffeur près de vous.'
                : 'Rien ici pour le moment.'}
            </p>
            {activeTab === 'all' && !isHairdresser && (
              <Link
                href="/map"
                className="mt-4 gradient-gold text-ink text-sm font-semibold px-6 py-3 rounded-full"
              >
                Voir la carte →
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((booking) => {
              const other = isHairdresser ? booking.client : booking.hairdresser
              const { day, time } = formatSlot(
                booking.availability?.start_time,
                booking.availability?.end_time
              )
              const canChat = booking.status === 'accepted'
              const canCancel =
                !isHairdresser && ['pending', 'accepted'].includes(booking.status)

              return (
                <div
                  key={booking.id}
                  className={`glass rounded-3xl p-5 border transition-all ${
                    booking.status === 'accepted'
                      ? 'border-[var(--gold)]/15 glass-gold'
                      : 'border-[var(--glass-border)]'
                  }`}
                >
                  {/* Profil de l'autre personne */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden bg-ink-soft flex-shrink-0">
                        {other?.avatar_url ? (
                          <img src={other.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-lg font-bold text-[var(--gold)]">
                            {other?.firstname?.[0]}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-cream">
                          {other?.firstname} {other?.lastname}
                        </p>
                        <p className="text-xs text-stone-500 capitalize">
                          {isHairdresser ? 'Client' : 'Coiffeur·se'}
                        </p>
                      </div>
                    </div>
                    {statusBadge(booking.status)}
                  </div>

                  {/* Créneau */}
                  <div className="glass bg-ink-soft/50 rounded-xl p-3 mb-4">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">📅</span>
                      <div>
                        <p className="text-sm text-cream capitalize">{day}</p>
                        <p className="text-xs text-stone-400">{time}</p>
                      </div>
                    </div>
                  </div>

                  {/* Services (si coiffeur) */}
                  {!isHairdresser && booking.hairdresser?.services?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {booking.hairdresser.services.slice(0, 3).map((s: any) => (
                        <span
                          key={s.id}
                          className="text-xs glass-gold border border-[var(--gold)]/15 text-[var(--gold-light)] px-2.5 py-1 rounded-full"
                        >
                          {s.icon} {s.name}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Note */}
                  {booking.note && (
                    <p className="text-xs text-stone-400 italic mb-4 bg-ink-soft rounded-lg px-3 py-2">
                      "{booking.note}"
                    </p>
                  )}

                  {/* Actions */}
                  <div className="flex gap-2">
                    {/* Hairdresser: accept/decline pending */}
                    {isHairdresser && booking.status === 'pending' && (
                      <>
                        <button
                          onClick={() => updateBookingStatus(booking.id, 'declined')}
                          className="flex-1 bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium rounded-xl py-2.5 active:scale-95 transition-all"
                        >
                          ✗ Refuser
                        </button>
                        <button
                          onClick={() => updateBookingStatus(booking.id, 'accepted')}
                          className="flex-2 gradient-gold text-ink text-sm font-semibold rounded-xl py-2.5 px-5 active:scale-95 transition-all"
                        >
                          ✓ Accepter
                        </button>
                      </>
                    )}

                    {/* Client: annuler */}
                    {canCancel && (
                      <button
                        onClick={() => updateBookingStatus(booking.id, 'cancelled')}
                        className="bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium rounded-xl py-2.5 px-4 active:scale-95 transition-all"
                      >
                        Annuler
                      </button>
                    )}

                    {/* Chat */}
                    {canChat && (
                      <Link
                        href={`/chat/${booking.id}`}
                        className="flex-1 flex items-center justify-center gap-2 gradient-gold text-ink text-sm font-semibold rounded-xl py-2.5 active:scale-95 transition-all"
                      >
                        💬 Ouvrir le chat
                      </Link>
                    )}

                    {/* Marquer terminée */}
                    {isHairdresser && booking.status === 'accepted' && (
                      <button
                        onClick={() => updateBookingStatus(booking.id, 'completed')}
                        className="flex-1 glass border border-[var(--glass-border)] text-stone-300 text-sm font-medium rounded-xl py-2.5 active:scale-95 transition-all"
                      >
                        ✓ Marquer terminée
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
