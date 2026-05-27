'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { User as SupabaseUser } from '@supabase/supabase-js'
import { useRouter } from 'next/navigation'
import { getSupabaseClient } from '@/lib/supabase/client'
import type { User, RegisterForm, LoginForm } from '@/types'

interface AuthState {
  user: SupabaseUser | null
  profile: User | null
  loading: boolean
  error: string | null
}

export function useAuth() {
  const supabase = getSupabaseClient()
  const router = useRouter()
  const initDone = useRef(false)

  const [state, setState] = useState<AuthState>({
    user: null,
    profile: null,
    loading: true,
    error: null,
  })

  const fetchProfile = useCallback(
    async (userId: string): Promise<User | null> => {
      const { data, error } = await supabase
        .from('users')
        .select('*, user_services(service_id, services(*))')
        .eq('id', userId)
        .single()

      if (error || !data) return null

      return {
        ...data,
        services: data.user_services?.map((us: { services: unknown }) => us.services) ?? [],
      }
    },
    [supabase]
  )

  const applySession = useCallback(
    async (user: SupabaseUser | null) => {
      if (!user) {
        setState({ user: null, profile: null, loading: false, error: null })
        return
      }
      const profile = await fetchProfile(user.id)
      setState({ user, profile, loading: false, error: null })
    },
    [fetchProfile]
  )

  useEffect(() => {
    let cancelled = false

    const finishLoading = () => {
      if (!cancelled) {
        setState((s) => (s.loading ? { ...s, loading: false } : s))
      }
    }

    // Filet de sécurité si Supabase ne répond pas
    const timeout = setTimeout(finishLoading, 8000)

    const init = async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession()
        if (cancelled) return
        if (error) {
          console.warn('getSession error:', error.message)
          finishLoading()
          return
        }
        await applySession(session?.user ?? null)
      } catch (e) {
        console.warn('Auth init failed:', e)
        finishLoading()
      } finally {
        initDone.current = true
      }
    }

    init()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // Éviter le deadlock Supabase : pas d'async direct sur INITIAL_SESSION
      if (event === 'INITIAL_SESSION') return

      if (event === 'SIGNED_OUT') {
        setState({ user: null, profile: null, loading: false, error: null })
        router.push('/login')
        return
      }

      if (session?.user) {
        setState((s) => ({ ...s, user: session.user, loading: !initDone.current }))
        void applySession(session.user)
      } else {
        setState({ user: null, profile: null, loading: false, error: null })
      }
    })

    return () => {
      cancelled = true
      clearTimeout(timeout)
      subscription.unsubscribe()
    }
  }, [supabase, applySession, router])

  const register = async (form: RegisterForm) => {
    setState((s) => ({ ...s, loading: true, error: null }))

    if (form.password !== form.confirmPassword) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Les mots de passe ne correspondent pas.',
      }))
      return { error: 'password_mismatch' }
    }

    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        data: {
          firstname: form.firstname,
          lastname: form.lastname,
          role: form.role,
        },
      },
    })

    if (error) {
      setState((s) => ({ ...s, loading: false, error: error.message }))
      return { error: error.message }
    }

    setState((s) => ({ ...s, loading: false }))
    return { error: null }
  }

  const login = async (form: LoginForm) => {
    setState((s) => ({ ...s, loading: true, error: null }))

    const { error } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })

    if (error) {
      setState((s) => ({
        ...s,
        loading: false,
        error: 'Email ou mot de passe incorrect.',
      }))
      return { error: error.message }
    }

    return { error: null }
  }

  const logout = async () => {
    if (state.profile?.role === 'hairdresser') {
      await supabase
        .from('users')
        .update({ is_online: false })
        .eq('id', state.profile.id)
    }
    await supabase.auth.signOut()
  }

  const updateProfile = async (updates: Partial<User>) => {
    if (!state.user) return { error: 'Non connecté' }

    const { error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', state.user.id)

    if (!error && state.profile) {
      setState((s) => ({
        ...s,
        profile: { ...s.profile!, ...updates },
      }))
    }

    return { error: error?.message ?? null }
  }

  const refreshProfile = async () => {
    if (!state.user) return
    const profile = await fetchProfile(state.user.id)
    setState((s) => ({ ...s, profile }))
  }

  return {
    user: state.user,
    profile: state.profile,
    loading: state.loading,
    error: state.error,
    isAuthenticated: !!state.user,
    isHairdresser: state.profile?.role === 'hairdresser',
    register,
    login,
    logout,
    updateProfile,
    refreshProfile,
  }
}
