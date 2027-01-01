import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import './style.css'
import { StrictMode, type ReactElement } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import type { Role } from './api.ts'
import { SessionProvider, useSession } from './session.tsx'
import { Shell } from './shell.tsx'
import { Home } from './pages/home.tsx'
import { Join, Profile, SignIn } from './pages/account.tsx'
import { Kitchen, NewListing, Planner } from './pages/kitchen.tsx'
import { Board, Needs } from './pages/board.tsx'
import { Jobs, Rescues } from './pages/rescues.tsx'
import { Assistant, Messages } from './pages/talk.tsx'
import { Overview, People } from './pages/admin.tsx'

const start: Record<Role, string> = { donor: 'kitchen', receiver: 'needs', customer: 'board', courier: 'jobs', admin: 'overview' }

function Pages() {
  const { me } = useSession()
  const only = (roles: Role[], page: ReactElement) => (me && roles.includes(me.role) ? page : <Navigate to="/app" replace />)
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/sign-in" element={me ? <Navigate to="/app" replace /> : <SignIn />} />
      <Route path="/join" element={me ? <Navigate to="/app" replace /> : <Join />} />
      <Route path="/app" element={me ? <Shell /> : <Navigate to="/sign-in" replace />}>
        <Route index element={me && <Navigate to={start[me.role]} replace />} />
        <Route path="kitchen" element={only(['donor'], <Kitchen />)} />
        <Route path="new" element={only(['donor'], <NewListing />)} />
        <Route path="planner" element={only(['donor'], <Planner />)} />
        <Route path="needs" element={only(['receiver'], <Needs />)} />
        <Route path="board" element={only(['receiver', 'customer', 'admin'], <Board />)} />
        <Route path="jobs" element={only(['courier'], <Jobs />)} />
        <Route path="rescues" element={<Rescues />} />
        <Route path="messages/:id?" element={<Messages />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="overview" element={only(['admin'], <Overview />)} />
        <Route path="people" element={only(['admin'], <People />)} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<main className="centre"><h1>Page not found</h1><Link className="btn" to="/">Go to the start</Link></main>} />
    </Routes>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SessionProvider><Pages /></SessionProvider>
    </BrowserRouter>
  </StrictMode>,
)
