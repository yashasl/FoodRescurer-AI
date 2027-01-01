import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ApiError, api, openLive, type Me } from './api.ts'

interface Session { me: Me | null; setMe: (me: Me | null) => void; signOut: () => Promise<void> }
const Ctx = createContext<Session | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>()
  const [down, setDown] = useState(false)

  const load = () => {
    setDown(false)
    api<Me>('/me').then(setMe, (e: ApiError) => (e.status === 401 ? setMe(null) : setDown(true)))
  }
  useEffect(load, [])

  useEffect(() => {
    const out = () => setMe(null)
    window.addEventListener('signed-out', out)
    return () => window.removeEventListener('signed-out', out)
  }, [])

  const id = me?.id
  useEffect(() => (id ? openLive() : undefined), [id])

  if (down) {
    return (
      <main className="centre">
        <h1>FoodRescue is not responding</h1>
        <p>The server may be restarting.</p>
        <button className="btn" onClick={load}>Try again</button>
      </main>
    )
  }
  if (me === undefined) return <main className="centre" aria-busy="true"><p>Loading…</p></main>

  const signOut = async () => {
    await api('/logout', 'POST').catch(() => {})
    setMe(null)
  }
  return <Ctx value={{ me, setMe, signOut }}>{children}</Ctx>
}

export const useSession = () => useContext(Ctx)!
export const useMe = () => useSession().me!
