'use client'

import { useEffect, useState } from 'react'
import { getSupabaseClient } from '@/lib/supabase/client'

export function useChat(bookingId: string | undefined) {
  const supabase = getSupabaseClient()
  const [messages, setMessages] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!bookingId) return

    const fetchMessages = async () => {
      const { data } = await supabase
        .from('messages')
        .select('*, sender:users!messages_sender_id_fkey(id, firstname, lastname, avatar_url)')
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: true })

      setMessages(data ?? [])
      setLoading(false)
    }

    fetchMessages()

    const channel = supabase
      .channel(`chat-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        async (payload) => {
          const { data } = await supabase
            .from('messages')
            .select('*, sender:users!messages_sender_id_fkey(id, firstname, lastname, avatar_url)')
            .eq('id', payload.new.id)
            .single()

          if (data) setMessages((prev) => [...prev, data])
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, bookingId])

  const sendMessage = async (senderId: string, content: string) => {
    if (!bookingId || !content.trim()) return { error: 'Message vide' }

    const { error } = await supabase.from('messages').insert({
      booking_id: bookingId,
      sender_id: senderId,
      content: content.trim(),
    })

    return { error: error?.message ?? null }
  }

  return { messages, loading, sendMessage }
}
