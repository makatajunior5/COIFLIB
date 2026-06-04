'use client'

import { useState, useRef, useEffect } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { getSupabaseClient } from '@/lib/supabase/client'

const ALL_SERVICES = [
  { id: '11111111-0000-0000-0000-000000000001', name: 'Nattes', icon: '🧶' },
  { id: '11111111-0000-0000-0000-000000000002', name: 'Tresses', icon: '✨' },
  { id: '11111111-0000-0000-0000-000000000003', name: 'Dégradé', icon: '✂️' },
  { id: '11111111-0000-0000-0000-000000000004', name: 'Brushing', icon: '💨' },
  { id: '11111111-0000-0000-0000-000000000005', name: 'Coupe courte', icon: '✂️' },
  { id: '11111111-0000-0000-0000-000000000006', name: 'Coupe longue', icon: '💇' },
  { id: '11111111-0000-0000-0000-000000000007', name: 'Couleur', icon: '🎨' },
  { id: '11111111-0000-0000-0000-000000000008', name: 'Balayage', icon: '🌈' },
  { id: '11111111-0000-0000-0000-000000000009', name: 'Lissage', icon: '🔥' },
  { id: '11111111-0000-0000-0000-000000000010', name: 'Chignon', icon: '👑' },
]

export default function ProfilePage() {
  const { profile, loading, user, updateProfile, logout, refreshProfile } = useAuth()
  const supabase = getSupabaseClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const [form, setForm] = useState({
    firstname: '',
    lastname: '',
    bio: '',
  })

  const [selectedServices, setSelectedServices] = useState<string[]>([])

  useEffect(() => {
    if (profile) {
      setForm({
        firstname: profile.firstname,
        lastname: profile.lastname,
        bio: profile.bio ?? '',
      })
      setSelectedServices(profile.services?.map((s) => s.id) ?? [])
    }
  }, [profile])

  const handleSave = async () => {
    if (!profile) return
    setSaving(true)
    await updateProfile({ ...form })

    if (profile.role === 'hairdresser') {
      await supabase.from('user_services').delete().eq('user_id', profile.id)
      if (selectedServices.length > 0) {
        await supabase.from('user_services').insert(
          selectedServices.map((sid) => ({
            user_id: profile.id,
            service_id: sid,
          }))
        )
      }
      await refreshProfile()
    }

    setSaving(false)
    setEditing(false)
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 3000)
  }

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !profile) return

    setUploadingAvatar(true)

    const ext = file.name.split('.').pop()
    const path = `avatars/${profile.id}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true })

    if (!uploadError) {
      const { data } = supabase.storage.from('avatars').getPublicUrl(path)
      await updateProfile({ avatar_url: data.publicUrl })
    }

    setUploadingAvatar(false)
  }

  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    )
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center pb-24">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-2 border-[var(--gold)] border-t-transparent animate-spin" />
          <p className="text-stone-500 text-sm">Chargement du profil…</p>
        </div>
      </div>
    )
  }

  if (!profile && user) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center pb-24 px-6 text-center">
        <p className="text-cream font-medium mb-2">Profil introuvable</p>
        <p className="text-stone-500 text-sm mb-6">
          Votre compte existe mais le profil n&apos;a pas pu être chargé.
        </p>
        <button
          onClick={() => refreshProfile()}
          className="gradient-gold text-ink font-semibold rounded-xl px-6 py-3"
        >
          Réessayer
        </button>
      </div>
    )
  }

  if (!profile) return null

  return (
    <div className="flex-1 pb-24 lg:pb-8 overflow-y-auto min-h-0">
      <div className="max-w-lg mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-3xl font-semibold text-cream">Mon profil</h1>
          {!editing ? (
            <button
              onClick={() => setEditing(true)}
              className="glass border border-[var(--glass-border)] text-stone-300 text-sm font-medium px-4 py-2 rounded-xl hover:border-[var(--gold)]/30 transition-colors"
            >
              ✏️ Modifier
            </button>
          ) : (
            <button onClick={() => setEditing(false)} className="text-stone-500 text-sm">
              Annuler
            </button>
          )}
        </div>

        <div className="flex flex-col items-center mb-8">
          <div className="relative mb-3">
            <div className="w-24 h-24 rounded-3xl overflow-hidden bg-ink-soft border-2 border-[var(--gold)]/20">
              {profile.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-[var(--gold)]">
                  {profile.firstname[0]}
                </div>
              )}
            </div>

            {uploadingAvatar && (
              <div className="absolute inset-0 rounded-3xl bg-ink/70 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-[var(--gold)] border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-2 -right-2 w-8 h-8 gradient-gold rounded-full flex items-center justify-center text-ink text-sm shadow-lg"
            >
              📷
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarUpload}
            className="hidden"
          />

          <div className="text-center">
            <h2 className="font-display text-xl font-semibold text-cream">
              {profile.firstname} {profile.lastname}
            </h2>
            <span
              className={`text-xs px-3 py-1 rounded-full mt-1 inline-block ${
                profile.role === 'hairdresser'
                  ? 'glass-gold border border-[var(--gold)]/20 text-[var(--gold-light)]'
                  : 'glass border border-[var(--glass-border)] text-stone-400'
              }`}
            >
              {profile.role === 'hairdresser' ? '✂️ Coiffeur·se' : '💆 Client·e'}
            </span>
          </div>
        </div>

        <div className="space-y-5">
          {editing ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-stone-500 uppercase tracking-wide mb-1.5">
                    Prénom
                  </label>
                  <input
                    type="text"
                    value={form.firstname}
                    onChange={(e) => setForm({ ...form, firstname: e.target.value })}
                    className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-stone-500 uppercase tracking-wide mb-1.5">
                    Nom
                  </label>
                  <input
                    type="text"
                    value={form.lastname}
                    onChange={(e) => setForm({ ...form, lastname: e.target.value })}
                    className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-500 uppercase tracking-wide mb-1.5">
                  Bio
                </label>
                <textarea
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  rows={3}
                  placeholder="Décrivez-vous en quelques mots…"
                  className="w-full bg-ink-soft border border-[var(--glass-border)] rounded-xl px-4 py-3 text-cream text-sm focus:outline-none focus:border-[var(--gold)] transition-colors resize-none"
                />
              </div>

              {profile.role === 'hairdresser' && (
                <div>
                  <label className="block text-xs text-stone-500 uppercase tracking-wide mb-3">
                    Mes spécialités
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALL_SERVICES.map((s) => {
                      const active = selectedServices.includes(s.id)
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => toggleService(s.id)}
                          className={`chip px-4 py-2 rounded-full text-sm border transition-all ${
                            active
                              ? 'glass-gold border-[var(--gold)]/40 text-[var(--gold-light)]'
                              : 'bg-ink-soft border-[var(--glass-border)] text-stone-400'
                          }`}
                        >
                          {s.icon} {s.name}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full gradient-gold text-ink font-semibold rounded-2xl py-4 active:scale-95 transition-all disabled:opacity-50"
              >
                {saving ? 'Enregistrement…' : '✓ Enregistrer les modifications'}
              </button>
            </>
          ) : (
            <>
              <div className="glass rounded-2xl p-5 space-y-4">
                <div>
                  <p className="text-xs text-stone-500 uppercase tracking-wide mb-1">Email</p>
                  <p className="text-cream text-sm">{profile.email}</p>
                </div>
                {profile.bio && (
                  <div>
                    <p className="text-xs text-stone-500 uppercase tracking-wide mb-1">Bio</p>
                    <p className="text-cream text-sm leading-relaxed">{profile.bio}</p>
                  </div>
                )}
                {profile.latitude && (
                  <div>
                    <p className="text-xs text-stone-500 uppercase tracking-wide mb-1">Position</p>
                    <p className="text-cream text-sm">
                      📍 {profile.latitude.toFixed(4)}°, {profile.longitude!.toFixed(4)}°
                    </p>
                  </div>
                )}
              </div>

              {profile.role === 'hairdresser' && profile.services && profile.services.length > 0 && (
                <div className="glass rounded-2xl p-5">
                  <p className="text-xs text-stone-500 uppercase tracking-wide mb-3">Spécialités</p>
                  <div className="flex flex-wrap gap-2">
                    {profile.services.map((s) => (
                      <span
                        key={s.id}
                        className="glass-gold border border-[var(--gold)]/20 text-[var(--gold-light)] text-sm px-3 py-1.5 rounded-full"
                      >
                        {s.icon} {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {saveSuccess && (
                <div className="glass-gold border border-[var(--gold)]/20 rounded-xl p-3 text-center animate-fade-in">
                  <p className="text-[var(--gold-light)] text-sm">✅ Profil mis à jour !</p>
                </div>
              )}
            </>
          )}

          <div className="text-center">
            <p className="text-xs text-stone-600">
              Membre depuis{' '}
              {new Date(profile.created_at).toLocaleDateString('fr-FR', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>

          <button
            onClick={logout}
            className="w-full bg-red-500/10 border border-red-500/20 text-red-400 font-medium rounded-2xl py-3.5 active:scale-95 transition-all"
          >
            Se déconnecter
          </button>
        </div>
      </div>
    </div>
  )
}
