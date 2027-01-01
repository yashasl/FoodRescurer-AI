import { useCallback, useEffect, useRef, useState } from 'react'

export type Role = 'donor' | 'receiver' | 'customer' | 'courier' | 'admin'
export type Level = 'critical' | 'urgent' | 'normal'
export type Topic = 'listings' | 'rescues' | 'requests' | 'messages' | 'notices'

export interface Me {
  id: number; name: string; org: string; email: string; role: Role; phone: string
  address: string; lat: number; lng: number; avgCovers: number; reliability: number
}
export interface Urgency { level: Level; minutesLeft: number; action: string }
export interface Safety { level: 'low' | 'moderate' | 'higher'; reasons: string[] }
export interface Listing {
  id: number; donorId: number; donor: string; title: string; diet: string; storage: string
  servings: number; left: number; cookedAt: number; bestBefore: number; mode: 'donate' | 'sell'
  pricePaise: number; address: string; lat: number; lng: number; notes: string
  state: 'open' | 'claimed' | 'expired' | 'withdrawn'; km: number; urgency: Urgency; safety: Safety
}
export interface Party { id: number; name: string; phone: string }
export interface Stop { address: string; lat: number; lng: number }
export interface Rescue {
  id: number; title: string; diet: string; kind: 'donation' | 'sale'; servings: number; amountPaise: number
  status: 'waiting' | 'assigned' | 'picked_up' | 'delivered' | 'failed' | 'cancelled'
  createdAt: number; updatedAt: number; cookedAt: number; bestBefore: number; urgency: Urgency
  pickup: Stop; drop: Stop; tripKm: number; donor: Party; recipient: Party; courier: Party | null
}
export interface FoodRequest {
  id: number; diet: string; servings: number; neededBy: number; notes: string; createdAt: number
  status: 'open' | 'matched' | 'fulfilled' | 'cancelled' | 'expired'
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export async function api<T>(path: string, method = 'GET', body?: object): Promise<T> {
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body && JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your connection and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && path !== '/login' && path !== '/me') window.dispatchEvent(new Event('signed-out'))
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'The server did not answer properly. Try again.')
  return data as T
}

const bus = new EventTarget()

/** One event stream per tab. Returns a function that closes it. */
export function openLive() {
  const source = new EventSource('/api/live')
  let opened = false
  source.onmessage = (e) => bus.dispatchEvent(new Event(e.data))
  // After a dropped connection we may have missed something, so refresh everything.
  source.onopen = () => {
    if (opened) bus.dispatchEvent(new Event('*'))
    opened = true
  }
  return () => source.close()
}

/** Loads a path and reloads it when one of the topics changes, and every minute if asked. */
export function useApi<T>(path: string | null, topics: Topic[] = [], everyMinute = false) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>({ path })
  const latest = useRef(0)
  const reload = useCallback(async () => {
    if (!path) return
    const turn = ++latest.current
    try {
      const data = await api<T>(path)
      if (turn === latest.current) setState({ path, data })
    } catch (e) {
      if (turn === latest.current) setState((s) => ({ path, data: s.path === path ? s.data : undefined, error: (e as Error).message }))
    }
  }, [path])

  const key = topics.join()
  useEffect(() => {
    void reload()
    const names = key ? [...key.split(','), '*'] : []
    names.forEach((t) => bus.addEventListener(t, reload))
    const timer = everyMinute ? setInterval(reload, 60_000) : undefined
    return () => {
      latest.current++
      names.forEach((t) => bus.removeEventListener(t, reload))
      clearInterval(timer)
    }
  }, [reload, key, everyMinute])

  return { data: state.path === path ? state.data : undefined, error: state.path === path ? state.error : undefined, reload }
}

/** Runs an action once at a time and keeps its error for display. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn: () => Promise<unknown>) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return { busy, error, run }
}
