// app/(main)/chat/[id]/page.tsx
'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useChat } from '@/hooks/index'
import { getSupabaseClient } from '@/lib/supabase/client'

export default function ChatPage() {
  const params = useParams()
  const router = useRouter()
  const bookingId = params.id as string
  const { profile } = useAuth()
  const { messages, loading, sendMessage } = useChat(bookingId)
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const [booking, setBooking] = useState<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const supabase = getSupabaseClient()

  // Charger le booking pour vérifier l'accès
  useEffect(() => {
    if (!bookingId || !profile) return
    supabase
      .from('bookings')
      .select(`
        *,
        client:users!bookings_client_id_fkey(id, firstname, lastname, avatar_url),
        hairdresser:users!bookings_hairdresser_id_fkey(id, firstname, lastname, avatar_url),
        availability(*)
      `)
      .eq('id', bookingId)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          router.push('/bookings')
          return
        }
        if (data.status !== 'accepted') {
          router.push('/bookings')
          return
        }
        if (data.client_id !== profile.id && data.hairdresser_id !== profile.id) {
          router.push('/bookings')
          return
        }
        setBooking(data)
      })
  }, [bookingId, profile, supabase, router])

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSend = async () => {
    if (!input.trim() || !profile || sending) return
    setSending(true)
    const content = input.trim()
    setInput('')
    await sendMessage(profile.id, content)
    setSending(false)
    inputRef.current?.focus()
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const formatTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)

    if (d.toDateString() === today.toDateString()) return "Aujourd'hui"
    if (d.toDateString() === yesterday.toDateString()) return 'Hier'
    return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
  }

  // Grouper les messages par date
  const groupedMessages: { date: string; msgs: any[] }[] = []
  messages.forEach((msg) => {
    const date = formatDate(msg.created_at)
    const last = groupedMessages[groupedMessages.length - 1]
    if (last && last.date === date) {
      last.msgs.push(msg)
    } else {
      groupedMessages.push({ date, msgs: [msg] })
    }
  })

  const other = booking
    ? profile?.id === booking.client_id
      ? booking.hairdresser
      : booking.client
    : null

  if (!booking && !loading) return null

  return (
    <div className="flex flex-col h-dvh bg-ink">
      {/* HEADER */}
      <div className="glass-dark border-b border-[var(--glass-border)] safe-top z-10">
        <div className="flex items-center gap-3 px-4 py-3">
          <Link
            href="/bookings"
            className="w-9 h-9 rounded-xl glass border border-[var(--glass-border)] flex items-center justify-center text-stone-300 hover:text-cream transition-colors"
          >
            ←
          </Link>

          {other && (
            <>
              <div className="relative">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-ink-soft">
                  {other.avatar_url ? (
                    <img src={other.avatar_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-bold text-[var(--gold)]">
                      {other.firstname?.[0]}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <p className="font-semibold text-cream text-sm">
                  {other.firstname} {other.lastname}
                </p>
                {booking?.availability && (
                  <p className="text-xs text-stone-500">
                    {new Date(booking.availability.start_time).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                    })}
                    {' · '}
                    {new Date(booking.availability.start_time).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                )}
              </div>
            </>
          )}

          <div className="ml-auto">
            <span className="text-xs glass-gold border border-[var(--gold)]/20 text-[var(--gold-light)] px-2.5 py-1 rounded-full">
              ✅ Confirmée
            </span>
          </div>
        </div>
      </div>

      {/* MESSAGES */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="w-8 h-8 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="text-4xl mb-3 animate-float">💬</div>
            <p className="text-stone-400 font-medium mb-1">Démarrez la conversation</p>
            <p className="text-stone-600 text-sm">
              Dites bonjour à {other?.firstname} !
            </p>
          </div>
        ) : (
          groupedMessages.map(({ date, msgs }) => (
            <div key={date}>
              {/* Séparateur date */}
              <div className="flex items-center gap-3 my-4">
                <div className="flex-1 h-px bg-[var(--glass-border)]" />
                <span className="text-xs text-stone-600 px-2">{date}</span>
                <div className="flex-1 h-px bg-[var(--glass-border)]" />
              </div>

              <div className="space-y-1">
                {msgs.map((msg, i) => {
                  const isOwn = msg.sender_id === profile?.id
                  const prevMsg = msgs[i - 1]
                  const showAvatar =
                    !isOwn && (!prevMsg || prevMsg.sender_id !== msg.sender_id)

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-end gap-2 animate-fade-in ${
                        isOwn ? 'flex-row-reverse' : 'flex-row'
                      }`}
                    >
                      {/* Avatar */}
                      {!isOwn && (
                        <div className="w-7 h-7 flex-shrink-0 mb-1">
                          {showAvatar ? (
                            <div className="w-7 h-7 rounded-full overflow-hidden bg-ink-soft">
                              {msg.sender?.avatar_url ? (
                                <img
                                  src={msg.sender.avatar_url}
                                  alt=""
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs font-bold text-[var(--gold)]">
                                  {msg.sender?.firstname?.[0]}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="w-7 h-7" />
                          )}
                        </div>
                      )}

                      {/* Bulle */}
                      <div
                        className={`max-w-[75%] group ${
                          isOwn ? 'items-end' : 'items-start'
                        } flex flex-col`}
                      >
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                            isOwn
                              ? 'gradient-gold text-ink rounded-br-sm'
                              : 'glass border border-[var(--glass-border)] text-cream rounded-bl-sm'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <span className="text-[10px] text-stone-600 mt-1 px-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          {formatTime(msg.created_at)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* INPUT */}
      <div
        className="glass-dark border-t border-[var(--glass-border)] px-4 py-3"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 12px) + 12px)' }}
      >
        <div className="flex items-center gap-3">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message à ${other?.firstname ?? ''}…`}
            className="flex-1 bg-ink-soft border border-[var(--glass-border)] rounded-2xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors placeholder-stone-600"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            className="w-11 h-11 gradient-gold rounded-2xl flex items-center justify-center disabled:opacity-40 active:scale-90 transition-all flex-shrink-0"
          >
            {sending ? (
              <div className="w-4 h-4 border-2 border-ink border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13M22 2L15 22L11 13M22 2L2 9L11 13" stroke="#0a0a0a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
