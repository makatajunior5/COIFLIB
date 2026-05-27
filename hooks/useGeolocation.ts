'use client'

import { useState, useEffect, useCallback } from 'react'
import type { MapCoordinates } from '@/types'

interface GeolocationState {
  position: MapCoordinates | null
  error: string | null
  loading: boolean
}

export function useGeolocation(watchPosition = false) {
  const [state, setState] = useState<GeolocationState>({
    position: null,
    error: null,
    loading: true,
  })

  const getCurrentPosition = useCallback(() => {
    if (!navigator.geolocation) {
      setState({ position: null, error: 'Géolocalisation non supportée.', loading: false })
      return
    }

    setState((s) => ({ ...s, loading: true }))

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setState({
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          error: null,
          loading: false,
        })
      },
      (err) => {
        setState({
          position: null,
          error: 'Impossible d\'obtenir votre position.',
          loading: false,
        })
        console.warn('Geolocation error:', err)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }, [])

  useEffect(() => {
    if (!watchPosition) {
      getCurrentPosition()
      return
    }

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setState({
          position: { lat: pos.coords.latitude, lng: pos.coords.longitude },
          error: null,
          loading: false,
        })
      },
      () => {
        setState((s) => ({ ...s, error: 'Position perdue.', loading: false }))
      },
      { enableHighAccuracy: true }
    )

    return () => navigator.geolocation.clearWatch(watchId)
  }, [watchPosition, getCurrentPosition])

  return { ...state, refresh: getCurrentPosition }
}
