import { Link } from 'react-router-dom'
import { useApi, type Listing } from '../api.ts'
import { useSession } from '../session.tsx'
import { ListingTicket } from '../ui.tsx'

const now = Date.now()
const sample = (id: number, title: string, left: number, servings: number, hoursAgo: number, minutes: number, level: 'critical' | 'urgent' | 'normal', extra: Partial<Listing>): Listing => ({
  id, title, left, servings, donorId: 0, donor: 'Your kitchen', diet: 'veg', storage: 'hot', cookedAt: now - hoursAgo * 3600_000,
  bestBefore: now + minutes * 60_000, mode: 'donate', pricePaise: 0, address: 'Indiranagar', lat: 0, lng: 0, notes: '', state: 'open', km: 2.4,
  urgency: { level, minutesLeft: minutes, action: '' }, safety: { level: 'low', reasons: [] }, ...extra,
})
const samples = [
  sample(1, 'Vegetable pulao', 40, 40, 4, 55, 'critical', {}),
  sample(2, 'Wedding sweets', 48, 60, 3, 190, 'urgent', { mode: 'sell', pricePaise: 3000, storage: 'room', donor: 'A caterer', address: 'Basavanagudi', km: 5.1 }),
]
const people = [
  ['Kitchens', 'Post what is left after service, free or at a low price. The cook planner helps you have less left tomorrow.'],
  ['Organisations', 'Say how many people you are feeding and by when. You get the three best offers and the reasons behind them.'],
  ['Customers', 'Buy good surplus meals nearby for less, while there is still time to enjoy them.'],
  ['Couriers', 'See what needs moving first, take a job, and carry it from kitchen to door.'],
]

export function Home() {
  const { me } = useSession()
  const impact = useApi<{ rescues: number; servings: number; kg: number; co2Kg: number }>('/impact')
  const i = impact.data
  return (
    <div className="home">
      <header className="bar">
        <Link to="/" className="brand">FoodRescue</Link>
        <div className="who">{me ? <Link to="/app">Open the app</Link> : <><Link to="/sign-in">Sign in</Link><Link to="/join">Join</Link></>}</div>
      </header>
      <main>
        <section className="hero">
          <div>
            <h1>Good food is on a clock.</h1>
            <p>FoodRescue moves surplus meals from kitchens to people who will eat them, before the time runs out.</p>
            <Link className="btn big" to={me ? '/app' : '/join'}>{me ? 'Open the app' : 'Join FoodRescue'}</Link>
          </div>
          <div className="rail" aria-label="Example listings">
            {samples.map((s) => <ListingTicket key={s.id} l={s} />)}
            <p className="hint">Example listings</p>
          </div>
        </section>
        {!!i?.rescues && (
          <section className="tally" aria-label="Results so far">
            <p><b>{i.servings.toLocaleString('en-IN')}</b> servings delivered</p>
            <p><b>{i.rescues.toLocaleString('en-IN')}</b> rescues finished</p>
            <p><b>{i.kg.toLocaleString('en-IN')} kg</b> of food kept out of the bin, estimated</p>
          </section>
        )}
        <section className="parts">
          <h2>Who it is for</h2>
          <dl>{people.map(([who, what]) => <div key={who}><dt>{who}</dt><dd>{what}</dd></div>)}</dl>
        </section>
      </main>
    </div>
  )
}
