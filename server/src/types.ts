export const roles = ['donor', 'receiver', 'customer', 'courier', 'admin'] as const
export type Role = (typeof roles)[number]
export type Diet = 'vegan' | 'veg' | 'non_veg' | 'mixed'
export type WantedDiet = 'any' | 'vegan' | 'veg' | 'non_veg'
export type Storage = 'hot' | 'room' | 'chilled' | 'frozen'
export type RescueStatus = 'waiting' | 'assigned' | 'picked_up' | 'delivered' | 'failed' | 'cancelled'

export interface User {
  id: number
  name: string
  org: string
  email: string
  pass_hash: string
  role: Role
  phone: string
  address: string
  lat: number
  lng: number
  avg_covers: number
  reliability: number
  active: number
  created_at: number
}

export interface Listing {
  id: number
  donor_id: number
  title: string
  diet: Diet
  storage: Storage
  servings: number
  left_over: number
  cooked_at: number
  best_before: number
  mode: 'donate' | 'sell'
  price_paise: number
  address: string
  lat: number
  lng: number
  notes: string
  withdrawn: number
  created_at: number
}

export interface FoodRequest {
  id: number
  receiver_id: number
  diet: WantedDiet
  servings: number
  needed_by: number
  notes: string
  status: 'open' | 'matched' | 'fulfilled' | 'cancelled'
  created_at: number
}

export interface Rescue {
  id: number
  listing_id: number
  request_id: number | null
  donor_id: number
  recipient_id: number
  courier_id: number | null
  kind: 'donation' | 'sale'
  servings: number
  amount_paise: number
  drop_address: string
  drop_lat: number
  drop_lng: number
  status: RescueStatus
  created_at: number
  updated_at: number
}
