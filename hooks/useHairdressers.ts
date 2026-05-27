'use client'

import { useEffect, useState, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { HairdresserProfile, HairdresserFilters } from '@/types'

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLon = ((lon2 - lon1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function useHairdressers(
  userPosition: { lat: number; lng: number } | null,
  filters: HairdresserFilters
) {
  const supabase = getSupabaseClient()
  const [hairdressers, setHairdressers] = useState<HairdresserProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchHairdressers = useCallback(async () => {
    setLoading(true)
    setError(null)

    let query = supabase
      .from('users')
      .select(`
        *,
        user_services!inner(
          service_id,
          services(*)
        )
      `)
      .eq('role', 'hairdresser')

    if (filters.online_only) {
      query = query.eq('is_online', true)
    }

    const { data, error: queryError } = await query

    if (queryError) {
      setError(queryError.message)
      setLoading(false)
      return
    }

    let result: HairdresserProfile[] = (data ?? []).map((h: any) => ({
      ...h,
      services: h.user_services?.map((us: any) => us.services).filter(Boolean) ?? [],
    }))

    if (filters.service_ids.length > 0) {
      result = result.filter((h) =>
        h.services.some((s) => filters.service_ids.includes(s.id))
      )
    }

    if (userPosition) {
      result = result
        .filter((h) => h.latitude !== null && h.longitude !== null)
        .map((h) => ({
          ...h,
          distance_km: haversineDistance(
            userPosition.lat,
            userPosition.lng,
            h.latitude!,
            h.longitude!
          ),
        }))
        .sort((a, b) => (a.distance_km ?? 0) - (b.distance_km ?? 0))

      if (filters.max_distance_km) {
        result = result.filter((h) => (h.distance_km ?? 0) <= filters.max_distance_km!)
      }
    }

    setHairdressers(result)
    setLoading(false)
  }, [supabase, filters, userPosition])

  useEffect(() => {
    fetchHairdressers()
  }, [fetchHairdressers])

  useEffect(() => {
    const channel = supabase
      .channel('hairdressers-online')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'users' },
        (payload) => {
          setHairdressers((prev) =>
            prev.map((h) =>
              h.id === payload.new.id ? { ...h, ...payload.new } : h
            )
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  return { hairdressers, loading, error, refresh: fetchHairdressers }
}
