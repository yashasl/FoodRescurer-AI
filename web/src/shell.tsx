import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { api, useApi, type Role } from './api.ts'
import { roleName, when } from './format.ts'
import { useSession } from './session.tsx'

const links: Record<Role, [string, string][]> = {
  donor: [['kitchen', 'My food'], ['new', 'Post food'], ['planner', 'Cook planner'], ['rescues', 'Rescues']],
  receiver: [['needs', 'My requests'], ['board', 'Free food'], ['rescues', 'Rescues']],
  customer: [['board', 'Market'], ['rescues', 'My orders']],
  courier: [['jobs', 'Open jobs'], ['rescues', 'My deliveries']],
  admin: [['overview', 'Overview'], ['people', 'People'], ['board', 'All food'], ['rescues', 'Rescues']],
}
interface Notices { notices: { id: number; body: string; link: string; seen: number; at: number }[]; unread: number; unreadMessages: number }

export function Shell() {
  const { me, signOut } = useSession()
  const inbox = useApi<Notices>('/notices', ['notices', 'messages'])
  const [open, setOpen] = useState(false)
  if (!me) return null
  const unread = inbox.data?.unread ?? 0

  const toggle = () => {
    setOpen(!open)
    if (!open && unread) void api('/notices/seen', 'POST').catch(() => {})
  }
  return (
    <div className="shell">
      <a className="skip" href="#main">Skip to content</a>
      <header className="bar">
        <Link to="/app" className="brand">FoodRescue</Link>
        <nav aria-label="Main">
          {links[me.role].map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <NavLink to="messages">Messages{!!inbox.data?.unreadMessages && <b className="badge">{inbox.data.unreadMessages}</b>}</NavLink>
          <NavLink to="assistant">Assistant</NavLink>
        </nav>
        <div className="who">
          <button aria-expanded={open} onClick={toggle}>Updates{unread > 0 && <b className="badge">{unread}</b>}</button>
          <NavLink to="profile" title={roleName[me.role]}>{me.org || me.name}</NavLink>
          <button onClick={signOut}>Sign out</button>
        </div>
      </header>
      {open && (
        <section className="updates" aria-label="Updates">
          {inbox.data?.notices.length ? (
            <ul>{inbox.data.notices.map((n) => <li key={n.id}><Link to={n.link} onClick={() => setOpen(false)}>{n.body}</Link><time>{when(n.at)}</time></li>)}</ul>
          ) : <p>No updates yet.</p>}
        </section>
      )}
      <main id="main"><Outlet /></main>
    </div>
  )
}
