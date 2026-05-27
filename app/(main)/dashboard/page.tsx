// app/(main)/dashboard/page.tsx
'use client'

import { useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useAvailability, useBookings } from '@/hooks/index'
import { getSupabaseClient } from '@/lib/supabase/client'
import Link from 'next/link'

const HOURS = Array.from({ length: 24 }, (_, i) => i)

export default function DashboardPage() {
  const { profile, updateProfile } = useAuth()
  const supabase = getSupabaseClient()

  const { slots, loading: slotsLoading, addSlot, deleteSlot } = useAvailability(profile?.id)
  const { bookings, loading: bookingsLoading, updateBookingStatus } = useBookings(
    profile?.id,
    'hairdresser'
  )

  // Toggle online
  const [togglingOnline, setTogglingOnline] = useState(false)

  // Ajout créneau
  const [showAddSlot, setShowAddSlot] = useState(false)
  const [slotDate, setSlotDate] = useState('')
  const [slotStartH, setSlotStartH] = useState(9)
  const [slotEndH, setSlotEndH] = useState(11)
  const [addingSlot, setAddingSlot] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  // GPS update
  const [updatingGps, setUpdatingGps] = useState(false)
  const [gpsSuccess, setGpsSuccess] = useState(false)

  const pendingBookings = bookings.filter((b) => b.status === 'pending')
  const activeBookings = bookings.filter((b) => b.status === 'accepted')
  const pastBookings = bookings.filter((b) =>
    ['declined', 'cancelled', 'completed'].includes(b.status)
  )

  const handleToggleOnline = async () => {
    if (!profile) return
    setTogglingOnline(true)
    await updateProfile({ is_online: !profile.is_online })
    setTogglingOnline(false)
  }

  const handleUpdateGps = () => {
    if (!profile || !navigator.geolocation) return
    setUpdatingGps(true)
    setGpsSuccess(false)

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await updateProfile({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        })
        setUpdatingGps(false)
        setGpsSuccess(true)
        setTimeout(() => setGpsSuccess(false), 3000)
      },
      () => {
        setUpdatingGps(false)
      },
      { enableHighAccuracy: true }
    )
  }

  const handleAddSlot = async () => {
    if (!slotDate) return
    setAddingSlot(true)
    setAddError(null)

    const start = new Date(`${slotDate}T${String(slotStartH).padStart(2, '0')}:00:00`)
    const end = new Date(`${slotDate}T${String(slotEndH).padStart(2, '0')}:00:00`)

    if (end <= start) {
      setAddError("L'heure de fin doit être après l'heure de début.")
      setAddingSlot(false)
      return
    }

    const { error } = await addSlot(start, end)
    if (error) {
      setAddError('Ce créneau chevauche un créneau existant.')
    } else {
      setShowAddSlot(false)
      setSlotDate('')
    }
    setAddingSlot(false)
  }

  const formatSlot = (start: string, end: string) => {
    const s = new Date(start)
    const e = new Date(end)
    return {
      day: s.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
      time: `${s.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – ${e.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
    }
  }

  const statusBadge = (status: string) => {
    const map: Record<string, { label: string; className: string }> = {
      pending: { label: 'En attente', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/20' },
      accepted: { label: 'Acceptée', className: 'bg-green-500/20 text-green-400 border-green-500/20' },
      declined: { label: 'Refusée', className: 'bg-red-500/20 text-red-400 border-red-500/20' },
      cancelled: { label: 'Annulée', className: 'bg-stone-700 text-stone-400 border-stone-600' },
      completed: { label: 'Terminée', className: 'bg-[var(--gold)]/20 text-[var(--gold-light)] border-[var(--gold)]/20' },
    }
    const s = map[status] ?? { label: status, className: 'bg-stone-700 text-stone-400' }
    return (
      <span className={`text-xs px-2.5 py-1 rounded-full border ${s.className}`}>
        {s.label}
      </span>
    )
  }

  if (!profile) return null

  return (
    <div className="flex-1 pb-24 lg:pb-8 overflow-y-auto">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="mb-8">
          <h1 className="font-display text-3xl font-semibold text-cream mb-1">
            Dashboard ✂️
          </h1>
          <p className="text-stone-400 text-sm">
            Bonjour {profile.firstname}, gérez vos disponibilités et réservations
          </p>
        </div>

        {/* Stats cards */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: 'En attente', value: pendingBookings.length, color: 'text-yellow-400' },
            { label: 'Acceptées', value: activeBookings.length, color: 'text-green-400' },
            { label: 'Créneaux libres', value: slots.filter((s) => !s.is_booked).length, color: 'text-[var(--gold-light)]' },
          ].map((stat) => (
            <div key={stat.label} className="glass rounded-2xl p-4 text-center">
              <p className={`font-display text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-stone-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Statut online + GPS */}
        <div className="glass rounded-3xl p-5 mb-6">
          <h2 className="font-display text-lg font-semibold text-cream mb-4">
            Mon statut
          </h2>

          {/* Toggle online */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-stone-200">
                {profile.is_online ? '🟢 En ligne' : '⭕ Hors ligne'}
              </p>
              <p className="text-xs text-stone-500 mt-0.5">
                {profile.is_online
                  ? 'Vous apparaissez sur la carte'
                  : 'Invisible pour les clients'}
              </p>
            </div>
            <button
              onClick={handleToggleOnline}
              disabled={togglingOnline}
              className={`relative w-14 h-7 rounded-full transition-colors duration-300 toggle-track ${
                profile.is_online ? 'bg-green-500' : 'bg-stone-700'
              }`}
            >
              <div
                className={`absolute top-1 left-1 w-5 h-5 bg-white rounded-full shadow toggle-thumb ${
                  profile.is_online ? 'translate-x-7' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Update GPS */}
          <button
            onClick={handleUpdateGps}
            disabled={updatingGps}
            className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-medium transition-all ${
              gpsSuccess
                ? 'bg-green-500/20 border border-green-500/30 text-green-400'
                : 'bg-ink-soft border border-[var(--glass-border)] text-stone-300 hover:border-stone-500'
            }`}
          >
            {updatingGps ? (
              <>
                <div className="w-4 h-4 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin" />
                Localisation…
              </>
            ) : gpsSuccess ? (
              <>✅ Position mise à jour</>
            ) : (
              <>📍 Mettre à jour ma position</>
            )}
          </button>

          {profile.latitude && profile.longitude && (
            <p className="text-xs text-stone-600 text-center mt-2">
              {profile.latitude.toFixed(4)}°, {profile.longitude.toFixed(4)}°
            </p>
          )}
        </div>

        {/* Demandes en attente */}
        {pendingBookings.length > 0 && (
          <div className="mb-6">
            <h2 className="font-display text-lg font-semibold text-cream mb-3">
              🔔 Demandes en attente ({pendingBookings.length})
            </h2>
            <div className="space-y-3">
              {pendingBookings.map((booking) => (
                <div key={booking.id} className="glass rounded-2xl p-4 animate-fade-in">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden bg-ink-soft flex-shrink-0">
                      {booking.client?.avatar_url ? (
                        <img src={booking.client.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[var(--gold)]">
                          {booking.client?.firstname?.[0]}
                        </div>
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-cream text-sm">
                        {booking.client?.firstname} {booking.client?.lastname}
                      </p>
                      {booking.availability && (
                        <p className="text-xs text-stone-400">
                          {formatSlot(booking.availability.start_time, booking.availability.end_time).day}
                          {' · '}
                          {formatSlot(booking.availability.start_time, booking.availability.end_time).time}
                        </p>
                      )}
                    </div>
                  </div>

                  {booking.note && (
                    <p className="text-xs text-stone-400 bg-ink-soft rounded-lg p-2.5 mb-3 italic">
                      "{booking.note}"
                    </p>
                  )}

                  <div className="flex gap-2">
                    <button
                      onClick={() => updateBookingStatus(booking.id, 'declined')}
                      className="flex-1 bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium rounded-xl py-2.5 active:scale-95 transition-all"
                    >
                      ✗ Refuser
                    </button>
                    <button
                      onClick={() => updateBookingStatus(booking.id, 'accepted')}
                      className="flex-2 gradient-gold text-ink text-sm font-semibold rounded-xl py-2.5 px-6 active:scale-95 transition-all"
                    >
                      ✓ Accepter
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Réservations acceptées */}
        {activeBookings.length > 0 && (
          <div className="mb-6">
            <h2 className="font-display text-lg font-semibold text-cream mb-3">
              ✅ Réservations confirmées
            </h2>
            <div className="space-y-3">
              {activeBookings.map((booking) => (
                <div key={booking.id} className="glass-gold rounded-2xl p-4 border border-[var(--gold)]/15">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl overflow-hidden bg-ink-soft">
                        {booking.client?.avatar_url ? (
                          <img src={booking.client.avatar_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[var(--gold)]">
                            {booking.client?.firstname?.[0]}
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-cream">
                          {booking.client?.firstname}
                        </p>
                        {booking.availability && (
                          <p className="text-xs text-stone-400">
                            {formatSlot(booking.availability.start_time, booking.availability.end_time).time}
                          </p>
                        )}
                      </div>
                    </div>
                    <Link
                      href={`/chat/${booking.id}`}
                      className="glass border border-[var(--glass-border)] text-stone-300 text-xs font-medium px-3 py-2 rounded-xl hover:border-[var(--gold)]/30 transition-colors"
                    >
                      💬 Chat
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Créneaux */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-semibold text-cream">
              📅 Mes créneaux
            </h2>
            <button
              onClick={() => setShowAddSlot((s) => !s)}
              className="gradient-gold text-ink text-xs font-semibold px-4 py-2 rounded-full active:scale-95 transition-all"
            >
              + Ajouter
            </button>
          </div>

          {/* Formulaire ajout */}
          {showAddSlot && (
            <div className="glass rounded-2xl p-4 mb-4 animate-fade-in">
              <p className="text-sm font-medium text-cream mb-3">Nouveau créneau</p>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-stone-500 mb-1 block">Date</label>
                  <input
                    type="date"
                    value={slotDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSlotDate(e.target.value)}
                    className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-stone-500 mb-1 block">Début</label>
                    <select
                      value={slotStartH}
                      onChange={(e) => setSlotStartH(Number(e.target.value))}
                      className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)]"
                    >
                      {HOURS.map((h) => (
                        <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-stone-500 mb-1 block">Fin</label>
                    <select
                      value={slotEndH}
                      onChange={(e) => setSlotEndH(Number(e.target.value))}
                      className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)]"
                    >
                      {HOURS.map((h) => (
                        <option key={h} value={h}>{String(h).padStart(2, '0')}:00</option>
                      ))}
                    </select>
                  </div>
                </div>

                {addError && (
                  <p className="text-red-400 text-xs">{addError}</p>
                )}

                <div className="flex gap-2">
                  <button
                    onClick={() => setShowAddSlot(false)}
                    className="flex-1 bg-ink-soft border border-[var(--glass-border)] text-stone-400 text-sm rounded-xl py-2.5"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleAddSlot}
                    disabled={!slotDate || addingSlot}
                    className="flex-2 gradient-gold text-ink text-sm font-semibold rounded-xl py-2.5 px-6 disabled:opacity-40"
                  >
                    {addingSlot ? 'Ajout…' : 'Confirmer'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Liste créneaux */}
          {slotsLoading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 skeleton rounded-2xl" />
              ))}
            </div>
          ) : slots.length === 0 ? (
            <div className="glass rounded-2xl p-6 text-center">
              <p className="text-2xl mb-2">📭</p>
              <p className="text-stone-400 text-sm">Aucun créneau ajouté.</p>
              <p className="text-stone-600 text-xs mt-1">Ajoutez vos disponibilités pour apparaître sur la carte.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {slots.map((slot) => {
                const { day, time } = formatSlot(slot.start_time, slot.end_time)
                return (
                  <div
                    key={slot.id}
                    className={`flex items-center justify-between p-4 rounded-2xl border ${
                      slot.is_booked
                        ? 'bg-ink-soft border-stone-700 opacity-60'
                        : 'glass border-[var(--glass-border)]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-medium text-cream capitalize">{day}</p>
                      <p className="text-xs text-stone-400">{time}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {slot.is_booked ? (
                        <span className="text-xs bg-stone-700 text-stone-400 px-2.5 py-1 rounded-full">
                          Réservé
                        </span>
                      ) : (
                        <button
                          onClick={() => deleteSlot(slot.id)}
                          className="w-8 h-8 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center text-xs hover:bg-red-500/20 transition-colors"
                        >
                          ✕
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
    </div>
  )
}
