// app/(main)/map/page.tsx
'use client'

import { useState, useEffect, useRef, useMemo } from 'react'
import 'mapbox-gl/dist/mapbox-gl.css'
import { useAuth } from '@/hooks/useAuth'
import { useGeolocation } from '@/hooks/index'
import { useHairdressers } from '@/hooks/index'
import { useBookings } from '@/hooks/index'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { HairdresserProfile, Service, HairdresserFilters } from '@/types'

const PARIS_CENTER: [number, number] = [2.3522, 48.8566]
const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? ''

// ============================================================
// Composant principal
// ============================================================
export default function MapPage() {
  const { profile } = useAuth()
  const { position, loading: geoLoading } = useGeolocation()
  const [filters, setFilters] = useState<HairdresserFilters>({
    service_ids: [],
    online_only: false,
  })
  const { hairdressers, loading } = useHairdressers(position, filters)
  const { createBooking } = useBookings(profile?.id, profile?.role ?? 'client')

  // Map state
  const mapContainer = useRef<HTMLDivElement>(null)
  const map = useRef<import('mapbox-gl').Map | null>(null)
  const mapboxglRef = useRef<typeof import('mapbox-gl').default | null>(null)
  const markers = useRef<Map<string, import('mapbox-gl').Marker>>(new Map())
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState<string | null>(null)

  // Bottom sheet state
  const [selectedHairdresser, setSelectedHairdresser] = useState<HairdresserProfile | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sheetMode, setSheetMode] = useState<'mini' | 'full'>('mini')

  // Booking state
  const [availabilities, setAvailabilities] = useState<any[]>([])
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null)
  const [bookingNote, setBookingNote] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)

  // All services for filters
  const [services, setServices] = useState<Service[]>([])
  const [searchQuery, setSearchQuery] = useState('')

  const supabase = getSupabaseClient()

  const filteredHairdressers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return hairdressers
    return hairdressers.filter((h) => {
      const fullName = `${h.firstname} ${h.lastname}`.toLowerCase()
      return (
        fullName.includes(q) ||
        h.firstname.toLowerCase().includes(q) ||
        h.bio?.toLowerCase().includes(q) ||
        h.services.some((s) => s.name.toLowerCase().includes(q))
      )
    })
  }, [hairdressers, searchQuery])

  const closeSheet = () => {
    setSheetOpen(false)
    setSheetMode('mini')
    setSelectedHairdresser(null)
    setSelectedSlot(null)
    setBookingNote('')
    setBookingSuccess(false)
  }

  // Charger les services
  useEffect(() => {
    supabase.from('services').select('*').then(({ data }) => {
      setServices(data ?? [])
    })
  }, [supabase])

  // Init carte (client uniquement, après dimension du conteneur)
  useEffect(() => {
    if (!MAPBOX_TOKEN || !MAPBOX_TOKEN.startsWith('pk.')) {
      setMapError('Token Mapbox manquant ou invalide dans .env.local')
      return
    }

    let cancelled = false
    let resizeObserver: ResizeObserver | null = null

    const initMap = async () => {
      const mapboxgl = (await import('mapbox-gl')).default
      mapboxglRef.current = mapboxgl
      mapboxgl.accessToken = MAPBOX_TOKEN

      const waitForContainer = () =>
        new Promise<HTMLDivElement>((resolve) => {
          const tick = () => {
            const el = mapContainer.current
            if (el && el.offsetWidth > 0 && el.offsetHeight > 0) {
              resolve(el)
              return
            }
            requestAnimationFrame(tick)
          }
          tick()
        })

      const container = await waitForContainer()
      if (cancelled || map.current) return

      const instance = new mapboxgl.Map({
        container,
        style: 'mapbox://styles/mapbox/dark-v11',
        center: PARIS_CENTER,
        zoom: 12,
        pitch: 20,
        attributionControl: false,
      })

      map.current = instance

      instance.on('load', () => {
        if (cancelled) return
        instance.resize()
        setMapReady(true)
        setMapError(null)
        instance.addControl(
          new mapboxgl.GeolocateControl({
            positionOptions: { enableHighAccuracy: true },
            trackUserLocation: true,
            showUserHeading: true,
          }),
          'bottom-right'
        )
      })

      instance.on('error', (e) => {
        console.warn('Mapbox error:', e)
        setMapError('Impossible de charger la carte Mapbox. Vérifie ton token.')
      })

      resizeObserver = new ResizeObserver(() => {
        instance.resize()
      })
      resizeObserver.observe(container)
    }

    void initMap().catch((e) => {
      console.warn('Map init failed:', e)
      setMapError('Erreur lors du chargement de la carte.')
    })

    return () => {
      cancelled = true
      resizeObserver?.disconnect()
      markers.current.forEach((m) => m.remove())
      markers.current.clear()
      map.current?.remove()
      map.current = null
      mapboxglRef.current = null
      setMapReady(false)
    }
  }, [])

  // Centrer sur la position utilisateur
  useEffect(() => {
    if (position && map.current) {
      map.current.flyTo({
        center: [position.lng, position.lat],
        zoom: 13,
        duration: 1500,
        essential: true,
      })
    }
  }, [position])

  // Mettre à jour les marqueurs des coiffeurs
  useEffect(() => {
    if (!map.current || !mapReady || !mapboxglRef.current) return

    const mapboxgl = mapboxglRef.current

    const currentIds = new Set(filteredHairdressers.map((h) => h.id))

    // Supprimer les anciens marqueurs
    markers.current.forEach((marker, id) => {
      if (!currentIds.has(id)) {
        marker.remove()
        markers.current.delete(id)
      }
    })

    // Ajouter ou mettre à jour les marqueurs
    filteredHairdressers.forEach((hairdresser) => {
      if (!hairdresser.latitude || !hairdresser.longitude) return

      const existing = markers.current.get(hairdresser.id)
      if (existing) return

      // Créer le DOM du marqueur
      const el = document.createElement('div')
      el.className = 'hairdresser-marker'
      el.innerHTML = `
        <div style="
          position: relative;
          cursor: pointer;
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1);
        ">
          <div style="
            width: 44px;
            height: 44px;
            border-radius: 50%;
            overflow: hidden;
            border: 2px solid ${hairdresser.is_online ? '#c9a84c' : '#4b5563'};
            box-shadow: 0 4px 20px rgba(0,0,0,0.5);
            background: #1a1a1a;
          ">
            ${
              hairdresser.avatar_url
                ? `<img src="${hairdresser.avatar_url}" style="width:100%;height:100%;object-fit:cover;" alt="" />`
                : `<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;font-size:18px;color:#c9a84c;font-weight:700;">${hairdresser.firstname[0]}</div>`
            }
          </div>
          ${
            hairdresser.is_online
              ? `<div style="
                position:absolute;bottom:1px;right:1px;
                width:12px;height:12px;
                background:#4ade80;border-radius:50%;
                border:2px solid #0a0a0a;
              "></div>`
              : ''
          }
        </div>
      `

      el.addEventListener('click', () => {
        setSelectedHairdresser(hairdresser)
        setSheetOpen(true)
        setSheetMode('mini')
        setBookingSuccess(false)
        setSelectedSlot(null)
        setBookingNote('')
        fetchAvailabilities(hairdresser.id)

        map.current?.flyTo({
          center: [hairdresser.longitude!, hairdresser.latitude!],
          zoom: 14,
          duration: 800,
        })
      })

      const marker = new mapboxgl.Marker({ element: el, anchor: 'center' })
        .setLngLat([hairdresser.longitude, hairdresser.latitude])
        .addTo(map.current!)

      markers.current.set(hairdresser.id, marker)
    })
  }, [filteredHairdressers, mapReady])

  const geocodePlace = async (query: string) => {
    if (!MAPBOX_TOKEN || !map.current) return
    try {
      const res = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&country=fr&limit=1&language=fr`
      )
      const data = await res.json()
      const feature = data.features?.[0]
      if (feature?.center) {
        map.current.flyTo({
          center: feature.center as [number, number],
          zoom: 13,
          duration: 1500,
        })
      }
    } catch (e) {
      console.warn('Geocoding failed:', e)
    }
  }

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = searchQuery.trim()
    if (q) void geocodePlace(q)
  }

  const fetchAvailabilities = async (hairdresserId: string) => {
    const { data } = await supabase
      .from('availability')
      .select('*')
      .eq('hairdresser_id', hairdresserId)
      .eq('is_booked', false)
      .gte('start_time', new Date().toISOString())
      .order('start_time')
      .limit(10)

    setAvailabilities(data ?? [])
  }

  const handleBooking = async () => {
    if (!selectedHairdresser || !selectedSlot || !profile) return
    setBookingLoading(true)

    const { error } = await createBooking(
      selectedHairdresser.id,
      selectedSlot,
      bookingNote || undefined
    )

    setBookingLoading(false)
    if (!error) {
      setBookingSuccess(true)
    }
  }

  const toggleFilter = (serviceId: string) => {
    setFilters((prev) => ({
      ...prev,
      service_ids: prev.service_ids.includes(serviceId)
        ? prev.service_ids.filter((id) => id !== serviceId)
        : [...prev.service_ids, serviceId],
    }))
  }

  const formatSlot = (start: string, end: string) => {
    const s = new Date(start)
    const e = new Date(end)
    const dayStr = s.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })
    const timeStr = `${s.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – ${e.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
    return { dayStr, timeStr }
  }

  return (
    <div className="relative flex-1 w-full h-full min-h-0 overflow-hidden bg-ink">
      {/* CARTE */}
      <div ref={mapContainer} className="absolute inset-0 z-0 min-h-[300px]" />

      {mapError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-6 bg-ink/90">
          <div className="glass rounded-2xl p-6 max-w-sm text-center border border-red-500/30">
            <p className="text-3xl mb-3">🗺️</p>
            <p className="text-cream font-medium mb-2">Carte indisponible</p>
            <p className="text-stone-400 text-sm">{mapError}</p>
          </div>
        </div>
      )}

      {/* Overlay gradient bas */}
      <div className="absolute bottom-0 inset-x-0 h-40 pointer-events-none"
        style={{ background: 'linear-gradient(to top, rgba(10,10,10,0.6), transparent)' }}
      />

      {/* HEADER STICKY avec filtres */}
      <div className="absolute top-0 inset-x-0 z-30 safe-top">
        <div className="px-4 pt-3 pb-2">
          <form onSubmit={handleSearchSubmit} className="glass-dark rounded-2xl px-4 py-3 flex items-center gap-3 mb-2">
            <span className="text-lg">🔍</span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Coiffeur, prestation ou ville…"
              className="flex-1 bg-transparent text-cream text-sm placeholder-stone-500 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-stone-500 hover:text-cream text-sm px-1"
                aria-label="Effacer"
              >
                ✕
              </button>
            )}
            <button
              type="submit"
              className="text-xs font-semibold text-[var(--gold-light)] px-2 py-1 rounded-lg hover:bg-white/5"
            >
              OK
            </button>
          </form>
          <p className="text-stone-500 text-xs px-1 mb-3">
            {filteredHairdressers.length} coiffeur{filteredHairdressers.length !== 1 ? 's' : ''}
            {searchQuery ? ' trouvé(s)' : ' disponible(s)'}
            {position && !searchQuery ? ' près de vous' : ''}
            {loading && (
              <span className="inline-block ml-2 w-3 h-3 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin align-middle" />
            )}
          </p>

          {/* Chips de filtres */}
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
            <button
              onClick={() => setFilters((f) => ({ ...f, online_only: !f.online_only }))}
              className={`chip flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
                filters.online_only
                  ? 'bg-green-500/20 border-green-500/40 text-green-400'
                  : 'glass-dark border-[var(--glass-border)] text-stone-300'
              }`}
            >
              🟢 En ligne
            </button>
            {services.map((service) => {
              const active = filters.service_ids.includes(service.id)
              return (
                <button
                  key={service.id}
                  onClick={() => toggleFilter(service.id)}
                  className={`chip flex-shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition-all ${
                    active
                      ? 'glass-gold border-[var(--gold)]/40 text-[var(--gold-light)]'
                      : 'glass-dark border-[var(--glass-border)] text-stone-300'
                  }`}
                >
                  {service.icon} {service.name}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* BOTTOM SHEET */}
      {sheetOpen && selectedHairdresser && (
        <>
          {/* Backdrop */}
          <div className="absolute inset-0 z-40 bg-black/40" onClick={closeSheet} />

          {/* Sheet */}
          <div
            className={`absolute inset-x-0 bottom-0 z-50 glass-dark rounded-t-3xl border-t border-[var(--glass-border)] animate-slide-up transition-all duration-400 ease-out overflow-hidden ${
              sheetMode === 'full' ? 'h-[85dvh]' : 'h-auto'
            }`}
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 16px) + 72px)' }}
          >
            <div className="flex items-center justify-between px-5 pt-3 pb-1">
              {sheetMode === 'full' ? (
                <button
                  type="button"
                  onClick={() => setSheetMode('mini')}
                  className="text-stone-400 hover:text-cream text-sm font-medium flex items-center gap-1"
                >
                  ← Retour
                </button>
              ) : (
                <div className="w-16" />
              )}
              <div className="w-10 h-1 bg-stone-600 rounded-full" />
              <button
                type="button"
                onClick={closeSheet}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-ink-soft text-stone-400 hover:text-cream hover:bg-stone-800 transition-colors"
                aria-label="Fermer"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto h-full px-5">
              <div className="flex items-center gap-4 mb-5">
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-ink-soft">
                    {selectedHairdresser.avatar_url ? (
                      <img
                        src={selectedHairdresser.avatar_url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-[var(--gold)]">
                        {selectedHairdresser.firstname[0]}
                      </div>
                    )}
                  </div>
                  {selectedHairdresser.is_online && (
                    <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-[var(--ink-mid)]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-semibold text-cream">
                      {selectedHairdresser.firstname}
                    </h2>
                    {selectedHairdresser.is_online ? (
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full border border-green-500/20">
                        En ligne
                      </span>
                    ) : (
                      <span className="text-xs bg-stone-800 text-stone-500 px-2 py-0.5 rounded-full">
                        Hors ligne
                      </span>
                    )}
                  </div>
                  {selectedHairdresser.distance_km !== undefined && (
                    <p className="text-sm text-stone-400 mt-0.5">
                      📍 {selectedHairdresser.distance_km.toFixed(1)} km de vous
                    </p>
                  )}
                  {selectedHairdresser.bio && (
                    <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                      {selectedHairdresser.bio}
                    </p>
                  )}
                </div>
              </div>

              {/* Services */}
              {selectedHairdresser.services.length > 0 && (
                <div className="mb-5">
                  <p className="text-xs text-stone-500 uppercase tracking-wide mb-2">
                    Spécialités
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedHairdresser.services.map((s) => (
                      <span
                        key={s.id}
                        className="glass-gold border border-[var(--gold)]/20 text-[var(--gold-light)] text-xs px-3 py-1.5 rounded-full"
                      >
                        {s.icon} {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Bouton voir disponibilités */}
              {sheetMode === 'mini' ? (
                <button
                  onClick={() => setSheetMode('full')}
                  className="w-full gradient-gold text-ink font-semibold rounded-2xl py-4 mt-2 active:scale-95 transition-all"
                >
                  Voir les disponibilités →
                </button>
              ) : (
                /* Mode FULL — Réservation */
                <div className="animate-fade-in">
                  {bookingSuccess ? (
                    <div className="text-center py-8">
                      <div className="text-5xl mb-4 animate-float">🎉</div>
                      <h3 className="font-display text-xl font-semibold text-cream mb-2">
                        Demande envoyée !
                      </h3>
                      <p className="text-stone-400 text-sm">
                        {selectedHairdresser.firstname} va recevoir votre demande.
                        Vous serez notifié·e dès qu'elle répond.
                      </p>
                      <button
                        onClick={closeSheet}
                        className="mt-6 glass border border-[var(--glass-border)] text-stone-300 font-medium rounded-xl px-6 py-3"
                      >
                        Fermer
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs text-stone-500 uppercase tracking-wide mb-3">
                        Créneaux disponibles
                      </p>

                      {availabilities.length === 0 ? (
                        <div className="text-center py-6">
                          <p className="text-2xl mb-2">📭</p>
                          <p className="text-stone-400 text-sm">
                            Aucun créneau disponible pour le moment.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2 mb-5">
                          {availabilities.map((slot) => {
                            const { dayStr, timeStr } = formatSlot(slot.start_time, slot.end_time)
                            const selected = selectedSlot === slot.id
                            return (
                              <button
                                key={slot.id}
                                onClick={() => setSelectedSlot(selected ? null : slot.id)}
                                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                                  selected
                                    ? 'glass-gold border-[var(--gold)]/40'
                                    : 'bg-ink-soft border-[var(--glass-border)] hover:border-stone-600'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-sm font-medium text-cream capitalize">{dayStr}</p>
                                    <p className="text-xs text-stone-400 mt-0.5">{timeStr}</p>
                                  </div>
                                  {selected && (
                                    <div className="w-6 h-6 rounded-full gradient-gold flex items-center justify-center">
                                      <span className="text-ink text-xs font-bold">✓</span>
                                    </div>
                                  )}
                                </div>
                              </button>
                            )
                          })}
                        </div>
                      )}

                      {selectedSlot && (
                        <div className="mb-5 animate-fade-in">
                          <label className="block text-xs text-stone-500 uppercase tracking-wide mb-2">
                            Note pour {selectedHairdresser.firstname} (optionnel)
                          </label>
                          <textarea
                            value={bookingNote}
                            onChange={(e) => setBookingNote(e.target.value)}
                            placeholder="Ex: coupe carrée plongeante, cheveux mi-longs…"
                            rows={3}
                            className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors resize-none"
                          />
                        </div>
                      )}

                      <button
                        onClick={handleBooking}
                        disabled={!selectedSlot || bookingLoading}
                        className="w-full gradient-gold text-ink font-semibold rounded-2xl py-4 disabled:opacity-40 active:scale-95 transition-all"
                      >
                        {bookingLoading ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="w-4 h-4 border-2 border-ink border-t-transparent rounded-full animate-spin" />
                            Envoi…
                          </span>
                        ) : (
                          '✨ Envoyer la demande'
                        )}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* Indicateur chargement géoloc */}
      {geoLoading && (
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 glass-dark rounded-full px-4 py-2 text-xs text-stone-300 z-30">
          📍 Localisation en cours…
        </div>
      )}
    </div>
  )
}
