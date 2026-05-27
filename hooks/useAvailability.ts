'use client'

import { useEffect, useState, useCallback } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'

export function useAvailability(hairdresserId: string | undefined) {
  const supabase = getSupabaseClient()
  const [slots, setSlots] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchSlots = useCallback(async () => {
    if (!hairdresserId) return
    setLoading(true)

    const { data } = await supabase
      .from('availability')
      .select('*')
      .eq('hairdresser_id', hairdresserId)
      .gte('start_time', new Date().toISOString())
      .order('start_time', { ascending: true })

    setSlots(data ?? [])
    setLoading(false)
  }, [supabase, hairdresserId])

  useEffect(() => {
    fetchSlots()
  }, [fetchSlots])

  const addSlot = async (startTime: Date, endTime: Date) => {
    if (!hairdresserId) return { error: 'Non connecté' }

    const { error } = await supabase.from('availability').insert({
      hairdresser_id: hairdresserId,
      start_time: startTime.toISOString(),
      end_time: endTime.toISOString(),
    })

    if (!error) fetchSlots()
    return { error: error?.message ?? null }
  }

  const deleteSlot = async (slotId: string) => {
    const { error } = await supabase
      .from('availability')
      .delete()
      .eq('id', slotId)
      .eq('is_booked', false)

    if (!error) fetchSlots()
    return { error: error?.message ?? null }
  }

  return { slots, loading, addSlot, deleteSlot, refresh: fetchSlots }
}
