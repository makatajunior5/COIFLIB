'use client'

import { useEffect, useState, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'

export function useBookings(userId: string | undefined, role: 'client' | 'hairdresser') {
  const supabase = getSupabaseClient()
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchBookings = useCallback(async () => {
    if (!userId) return
    setLoading(true)

    const column = role === 'client' ? 'client_id' : 'hairdresser_id'

    const { data, error } = await supabase
      .from('bookings')
      .select(`
        *,
        availability(*),
        client:users!bookings_client_id_fkey(id, firstname, lastname, avatar_url),
        hairdresser:users!bookings_hairdresser_id_fkey(id, firstname, lastname, avatar_url,
          user_services(service_id, services(*))
        )
      `)
      .eq(column, userId)
      .order('created_at', { ascending: false })

    if (!error) {
      setBookings(
        (data ?? []).map((b: any) => ({
          ...b,
          hairdresser: b.hairdresser
            ? {
                ...b.hairdresser,
                services:
                  b.hairdresser.user_services?.map((us: any) => us.services) ?? [],
              }
            : null,
        }))
      )
    }
    setLoading(false)
  }, [supabase, userId, role])

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  useEffect(() => {
    if (!userId) return
    const column = role === 'client' ? 'client_id' : 'hairdresser_id'

    const channel = supabase
      .channel(`bookings-${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bookings',
          filter: `${column}=eq.${userId}`,
        },
        () => {
          fetchBookings()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, userId, role, fetchBookings])

  const createBooking = async (
    hairdresser_id: string,
    availability_id: string,
    note?: string
  ) => {
    if (!userId) return { error: 'Non connecté' }

    const { data, error } = await supabase
      .from('bookings')
      .insert({
        client_id: userId,
        hairdresser_id,
        availability_id,
        note,
        status: 'pending',
      })
      .select()
      .single()

    if (!error) fetchBookings()
    return { data, error: error?.message ?? null }
  }

  const updateBookingStatus = async (
    bookingId: string,
    status: 'accepted' | 'declined' | 'cancelled' | 'completed'
  ) => {
    const { error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', bookingId)

    if (!error) fetchBookings()
    return { error: error?.message ?? null }
  }

  return { bookings, loading, createBooking, updateBookingStatus, refresh: fetchBookings }
}
