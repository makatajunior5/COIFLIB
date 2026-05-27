// ============================================================
// COIFLIB — Types TypeScript globaux
// ============================================================

export type UserRole = 'client' | 'hairdresser'

export type BookingStatus = 'pending' | 'accepted' | 'declined' | 'cancelled' | 'completed'

export type NotificationType =
  | 'booking_request'
  | 'booking_accepted'
  | 'booking_declined'
  | 'new_message'

// ============================================================
// DATABASE TYPES (correspondant aux tables Supabase)
// ============================================================

export interface DbUser {
  id: string
  firstname: string
  lastname: string
  email: string
  role: UserRole
  avatar_url: string | null
  bio: string | null
  latitude: number | null
  longitude: number | null
  is_online: boolean
  created_at: string
  updated_at: string
}

export interface DbService {
  id: string
  name: string
  icon: string | null
  category: string
}

export interface DbUserService {
  user_id: string
  service_id: string
}

export interface DbAvailability {
  id: string
  hairdresser_id: string
  start_time: string
  end_time: string
  is_booked: boolean
  created_at: string
}

export interface DbBooking {
  id: string
  client_id: string
  hairdresser_id: string
  availability_id: string
  status: BookingStatus
  note: string | null
  created_at: string
  updated_at: string
}

export interface DbMessage {
  id: string
  booking_id: string
  sender_id: string
  content: string
  is_read: boolean
  created_at: string
}

export interface DbNotification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  is_read: boolean
  reference_id: string | null
  created_at: string
}

// ============================================================
// APP TYPES (enrichis avec les jointures)
// ============================================================

export interface User extends DbUser {
  services?: Service[]
}

export interface Service extends DbService {}

export interface HairdresserProfile extends DbUser {
  services: Service[]
  next_availability?: Availability
  distance_km?: number
}

export interface Availability extends DbAvailability {
  hairdresser?: HairdresserProfile
}

export interface Booking extends DbBooking {
  client?: User
  hairdresser?: HairdresserProfile
  availability?: Availability
}

export interface Message extends DbMessage {
  sender?: User
}

export interface Notification extends DbNotification {}

// ============================================================
// FORM TYPES
// ============================================================

export interface RegisterForm {
  firstname: string
  lastname: string
  email: string
  password: string
  confirmPassword: string
  role: UserRole
}

export interface LoginForm {
  email: string
  password: string
}

export interface BookingForm {
  availability_id: string
  note?: string
}

// ============================================================
// MAP TYPES
// ============================================================

export interface MapCoordinates {
  lat: number
  lng: number
}

export interface MapBounds {
  north: number
  south: number
  east: number
  west: number
}

// ============================================================
// FILTER TYPES
// ============================================================

export interface HairdresserFilters {
  service_ids: string[]
  online_only: boolean
  max_distance_km?: number
}

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T> {
  data: T | null
  error: string | null
}

export interface PaginatedResponse<T> {
  data: T[]
  count: number
  page: number
  per_page: number
}

// ============================================================
// SUPABASE REALTIME
// ============================================================

export interface RealtimePayload<T> {
  eventType: 'INSERT' | 'UPDATE' | 'DELETE'
  new: T
  old: Partial<T>
  schema: string
  table: string
}
