import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, useAction, useApi, type FoodRequest, type Listing } from '../api.ts'
import { dietName, fromInput, plural, rupees, toInput, when } from '../format.ts'
import { PinMap } from '../map.tsx'
import { useMe } from '../session.tsx'
import { Empty, ListingTicket, Loaded, Page, Problem } from '../ui.tsx'

function Claim({ l, requestId, suggest }: { l: Listing; requestId?: number; suggest?: number }) {
  const go = useNavigate()
  const act = useAction()
  const [n, setN] = useState(String(Math.min(l.left, suggest ?? (l.mode === 'sell' ? 1 : l.left))))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    void act.run(async () => {
      await api(`/listings/${l.id}/claim`, 'POST', { servings: Number(n), requestId })
      go('/app/rescues')
    })
  }
  return (
    <form className="claim" onSubmit={submit}>
      <label>Servings<input type="number" min={1} max={l.left} value={n} onChange={(e) => setN(e.target.value)} required /></label>
      <button className="btn" disabled={act.busy}>{l.mode === 'sell' ? `Order for ${rupees(l.pricePaise * (Number(n) || 0))}` : 'Claim food'}</button>
      <Link to={`/app/messages/${l.donorId}`}>Ask the kitchen</Link>
      <Problem text={act.error} />
    </form>
  )
}

export function Board() {
  const me = useMe()
  const from = useApi<Listing[]>('/listings', ['listings'], true)
  const [diet, setDiet] = useState('any')
  const [sort, setSort] = useState('time')
  const [map, setMap] = useState(false)
  const selling = me.role === 'customer'
  return (
    <Page title={selling ? 'Market' : me.role === 'admin' ? 'All food' : 'Free food'} intro={selling ? 'Pay the kitchen directly. No money moves through this app.' : undefined}>
      <div className="filters">
        <label>Diet<select value={diet} onChange={(e) => setDiet(e.target.value)}><option value="any">Any</option><option value="veg">Vegetarian and vegan</option><option value="vegan">Vegan only</option><option value="non_veg">Non-veg</option></select></label>
        <label>Sort by<select value={sort} onChange={(e) => setSort(e.target.value)}><option value="time">Least time left</option><option value="near">Nearest</option>{selling && <option value="price">Lowest price</option>}</select></label>
        <button className="btn quiet" aria-pressed={map} onClick={() => setMap(!map)}>{map ? 'Hide map' : 'Show map'}</button>
      </div>
      <Loaded from={from}>
        {(all) => {
          const list = all
            .filter((l) => diet === 'any' || (diet === 'veg' ? ['veg', 'vegan'].includes(l.diet) : diet === 'non_veg' ? ['non_veg', 'mixed'].includes(l.diet) : l.diet === diet))
            .sort((a, b) => (sort === 'near' ? a.km - b.km : sort === 'price' ? a.pricePaise - b.pricePaise : a.bestBefore - b.bestBefore))
          return (
            <>
              {map && <PinMap label="Map of available food" pins={[{ lat: me.lat, lng: me.lng, label: 'You', tone: 'home' }, ...list.map((l) => ({ lat: l.lat, lng: l.lng, label: `${l.title}, ${plural(l.left, 'serving')}`, tone: l.urgency.level }))]} />}
              {list.length ? (
                <div className="tickets">{list.map((l) => <ListingTicket key={l.id} l={l}>{me.role !== 'admin' && <Claim l={l} />}</ListingTicket>)}</div>
              ) : <Empty title={all.length ? 'Nothing fits this diet right now' : 'No food is listed right now'}><p>New food appears here by itself.</p></Empty>}
            </>
          )
        }}
      </Loaded>
    </Page>
  )
}

interface Match { score: number; km: number; reason: string; parts: Record<string, number>; listing: Listing }
const partName: Record<string, string> = { diet: 'Diet', servings: 'Servings', distance: 'Distance', time: 'Time', urgency: 'Urgency', reliability: 'Kitchen reliability' }

function MatchTicket({ request, m, onDismiss }: { request: FoodRequest; m: Match; onDismiss: () => void }) {
  const act = useAction()
  const [why, setWhy] = useState('')
  return (
    <ListingTicket l={m.listing}>
      <p className="score"><b>{m.score}</b> out of 100. {m.reason}</p>
      <details>
        <summary>How it scored</summary>
        <ul className="parts-list">{Object.entries(m.parts).map(([k, v]) => <li key={k}><span>{partName[k]}</span><meter min={0} max={100} value={v}>{v}</meter><b>{v}</b></li>)}</ul>
        {why ? <p>{why}</p> : <button className="link" disabled={act.busy} onClick={() => act.run(async () => setWhy((await api<{ text: string }>(`/requests/${request.id}/explain`, 'POST', { listingId: m.listing.id })).text))}>Explain in words</button>}
      </details>
      <Claim l={m.listing} requestId={request.id} suggest={request.servings} />
      <button className="link" disabled={act.busy} onClick={() => act.run(async () => { await api(`/requests/${request.id}/dismiss`, 'POST', { listingId: m.listing.id }); onDismiss() })}>Not for us</button>
      <Problem text={act.error} />
    </ListingTicket>
  )
}

function OpenRequest({ r }: { r: FoodRequest }) {
  const from = useApi<{ matches: Match[] }>(`/requests/${r.id}/matches`, ['listings'], true)
  const act = useAction()
  return (
    <section className="request">
      <div className="page-head">
        <div><h2>{plural(r.servings, 'serving')} by {when(r.neededBy)}</h2><p>{dietName[r.diet]}{r.notes && `. ${r.notes}`}</p></div>
        <button className="btn quiet" disabled={act.busy} onClick={() => act.run(() => api(`/requests/${r.id}/cancel`, 'POST'))}>Cancel request</button>
      </div>
      <Problem text={act.error} />
      <Loaded from={from}>
        {({ matches }) => matches.length
          ? <div className="tickets">{matches.map((m) => <MatchTicket key={m.listing.id} request={r} m={m} onDismiss={from.reload} />)}</div>
          : <Empty title="No match yet"><p>We keep looking while your request is open. Matches appear here by themselves.</p></Empty>}
      </Loaded>
    </section>
  )
}

const ended: Record<string, string> = { matched: 'On its way', fulfilled: 'Delivered', cancelled: 'Cancelled', expired: 'Time passed' }

export function Needs() {
  const from = useApi<FoodRequest[]>('/requests', ['requests'], true)
  const act = useAction()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>
    void act.run(async () => {
      await api('/requests', 'POST', { diet: f.diet, servings: Number(f.servings), neededBy: fromInput(f.neededBy), notes: f.notes })
      form.reset()
    })
  }
  return (
    <Page title="My requests" intro="Say what you need and we line up the best free food for it.">
      <form className="card request-form" onSubmit={submit}>
        <label className="field">Servings<input name="servings" type="number" min={1} max={5000} required /></label>
        <label className="field">Diet<select name="diet"><option value="any">Any</option><option value="veg">Vegetarian</option><option value="vegan">Vegan</option><option value="non_veg">Non-veg</option></select></label>
        <label className="field">Needed by<input name="neededBy" type="datetime-local" defaultValue={toInput(Date.now() + 4 * 3600_000)} required /></label>
        <label className="field">Notes<input name="notes" maxLength={500} /></label>
        <button className="btn" disabled={act.busy}>Find food</button>
        <Problem text={act.error} />
      </form>
      <Loaded from={from}>
        {(list) => {
          const past = list.filter((r) => r.status !== 'open')
          return (
            <>
              {list.filter((r) => r.status === 'open').map((r) => <OpenRequest key={r.id} r={r} />)}
              {past.length > 0 && <><h2>Earlier</h2><ul className="rows">{past.map((r) => <li key={r.id}><span>{plural(r.servings, 'serving')}, {dietName[r.diet].toLowerCase()}</span><span>{when(r.createdAt)}</span><b>{ended[r.status]}</b></li>)}</ul></>}
            </>
          )
        }}
      </Loaded>
    </Page>
  )
}
