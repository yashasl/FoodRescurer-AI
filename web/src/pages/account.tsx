import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, useAction, type Me, type Role } from '../api.ts'
import { PlaceField, type Place } from '../map.tsx'
import { useSession } from '../session.tsx'
import { Page, Problem } from '../ui.tsx'

const fields = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>

export function SignIn() {
  const { setMe } = useSession()
  const act = useAction()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = fields(e.currentTarget)
    void act.run(async () => setMe(await api<Me>('/login', 'POST', { email: f.email, password: f.password })))
  }
  return (
    <main className="centre">
      <Link to="/" className="brand dark">FoodRescue</Link>
      <form className="card narrow" onSubmit={submit}>
        <h1>Sign in</h1>
        <label className="field">Email<input name="email" type="email" autoComplete="email" required /></label>
        <label className="field">Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <Problem text={act.error} />
        <button className="btn" disabled={act.busy}>Sign in</button>
        <p>New here? <Link to="/join">Join FoodRescue</Link></p>
      </form>
    </main>
  )
}

const choices: [Role, string, string][] = [
  ['donor', 'Kitchen', 'We have surplus food'],
  ['receiver', 'Organisation', 'We feed people in need'],
  ['customer', 'Customer', 'I want to buy surplus meals'],
  ['courier', 'Courier', 'I can carry food'],
]

export function Join() {
  const { setMe } = useSession()
  const act = useAction()
  const [role, setRole] = useState<Role>('donor')
  const [place, setPlace] = useState<Place>({ address: '', lat: 12.9716, lng: 77.5946 })
  const group = role === 'donor' || role === 'receiver'
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = fields(e.currentTarget)
    void act.run(async () =>
      setMe(await api<Me>('/join', 'POST', {
        role, name: f.name, org: f.org ?? '', phone: f.phone, email: f.email, password: f.password,
        avgCovers: Number(f.avgCovers || 0), ...place,
      })),
    )
  }
  return (
    <main className="centre">
      <Link to="/" className="brand dark">FoodRescue</Link>
      <form className="card" onSubmit={submit}>
        <h1>Join FoodRescue</h1>
        <fieldset className="choices">
          <legend>You are a</legend>
          {choices.map(([value, label, hint]) => (
            <label key={value}><input type="radio" name="role" checked={role === value} onChange={() => setRole(value)} /><span><b>{label}</b>{hint}</span></label>
          ))}
        </fieldset>
        <div className="pair">
          <label className="field">Your name<input name="name" autoComplete="name" required minLength={2} maxLength={80} /></label>
          {group && <label className="field">{role === 'donor' ? 'Kitchen name' : 'Organisation name'}<input name="org" autoComplete="organization" required maxLength={120} /></label>}
          <label className="field">Phone<input name="phone" type="tel" autoComplete="tel" maxLength={20} /></label>
          {role === 'donor' && <label className="field">Usual guests per service<input name="avgCovers" type="number" min={0} max={5000} /></label>}
          <label className="field">Email<input name="email" type="email" autoComplete="email" required /></label>
          <label className="field">Password, 8 characters or more<input name="password" type="password" autoComplete="new-password" required minLength={8} /></label>
        </div>
        <PlaceField value={place} onChange={setPlace} />
        <Problem text={act.error} />
        <button className="btn" disabled={act.busy}>Create account</button>
        <p>Already a member? <Link to="/sign-in">Sign in</Link></p>
      </form>
    </main>
  )
}

export function Profile() {
  const { me, setMe } = useSession()
  const act = useAction()
  const [saved, setSaved] = useState(false)
  const [place, setPlace] = useState<Place>({ address: me!.address, lat: me!.lat, lng: me!.lng })
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = fields(e.currentTarget)
    setSaved(false)
    void act.run(async () => {
      setMe(await api<Me>('/me', 'PUT', { name: f.name, org: f.org, phone: f.phone, avgCovers: Number(f.avgCovers || 0), ...place }))
      setSaved(true)
    })
  }
  return (
    <Page title="Your profile" intro={me!.role === 'donor' || me!.role === 'courier' ? `Reliability ${me!.reliability.toFixed(1)} out of 10. It grows with each finished rescue.` : undefined}>
      <form className="card" onSubmit={submit}>
        <div className="pair">
          <label className="field">Your name<input name="name" defaultValue={me!.name} required minLength={2} maxLength={80} /></label>
          <label className="field">Organisation<input name="org" defaultValue={me!.org} maxLength={120} /></label>
          <label className="field">Phone<input name="phone" type="tel" defaultValue={me!.phone} maxLength={20} /></label>
          {me!.role === 'donor' && <label className="field">Usual guests per service<input name="avgCovers" type="number" min={0} max={5000} defaultValue={me!.avgCovers} /></label>}
        </div>
        <PlaceField value={place} onChange={setPlace} />
        <Problem text={act.error} />
        <button className="btn" disabled={act.busy}>Save profile</button>
        <span role="status">{saved && ' Profile saved'}</span>
      </form>
    </Page>
  )
}
