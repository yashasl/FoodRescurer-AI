import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, useAction, useApi, type Party, type Rescue } from '../api.ts'
import { plural, rupees, when } from '../format.ts'
import { PinMap } from '../map.tsx'
import { useMe } from '../session.tsx'
import { Empty, LifeBar, Loaded, Page, Problem } from '../ui.tsx'

const stages = ['waiting', 'assigned', 'picked_up', 'delivered'] as const
const stageName = { waiting: 'Waiting for a courier', assigned: 'Courier on the way', picked_up: 'Picked up', delivered: 'Delivered', failed: 'Not delivered', cancelled: 'Cancelled' }

function Person({ role, p }: { role: string; p: Party | null }) {
  const me = useMe()
  if (!p || p.id === me.id) return null
  return <div><dt>{role}</dt><dd>{p.name}{p.phone && <>, <a href={`tel:${p.phone}`}>{p.phone}</a></>} {me.role !== 'admin' && <Link to={`/app/messages/${p.id}`}>Message</Link>}</dd></div>
}

function RescueTicket({ r, job }: { r: Rescue; job?: boolean }) {
  const me = useMe()
  const go = useNavigate()
  const act = useAction()
  const [map, setMap] = useState(false)
  const at = stages.indexOf(r.status as (typeof stages)[number])
  const live = at >= 0 && at < 3
  const step = (name: string, ask?: string) => {
    if (!ask || confirm(ask)) void act.run(() => api(`/rescues/${r.id}/${name}`, 'POST'))
  }
  const mine = me.role === 'courier' && r.courier?.id === me.id
  return (
    <article className={`ticket ${live ? r.urgency.level : 'closed'}`}>
      <header><h3>{r.title}</h3><p className="count"><b>{r.servings}</b> servings</p></header>
      {live && <LifeBar {...r} />}
      {!job && (at >= 0
        ? <ol className="stages" aria-label={`Status: ${stageName[r.status]}`}>{stages.map((s, i) => <li key={s} className={i <= at ? 'done' : ''} aria-current={i === at ? 'step' : undefined}>{stageName[s]}</li>)}</ol>
        : <p className="tag">{stageName[r.status]}</p>)}
      <dl>
        <div><dt>From</dt><dd>{r.pickup.address}</dd></div>
        <div><dt>To</dt><dd>{r.drop.address || 'Address shown when you take the job'}</dd></div>
        <div><dt>Trip</dt><dd>{r.tripKm} km</dd></div>
        {r.kind === 'sale' && <div><dt>To pay</dt><dd>{rupees(r.amountPaise)}, directly to the kitchen</dd></div>}
        {!job && <><Person role="Kitchen" p={r.donor} /><Person role="For" p={r.recipient} /><Person role="Courier" p={r.courier} /></>}
        <div><dt>Claimed</dt><dd>{when(r.createdAt)}</dd></div>
      </dl>
      {map && <PinMap line label={`Trip for ${r.title}`} pins={[{ ...r.pickup, label: 'Pick up', tone: 'critical' }, { ...r.drop, label: 'Drop off', tone: 'home' }]} />}
      <footer>
        {job && <button className="btn" disabled={act.busy} onClick={() => act.run(async () => { await api(`/rescues/${r.id}/take`, 'POST'); go('/app/rescues') })}>Take job</button>}
        {mine && r.status === 'assigned' && <><button className="btn" disabled={act.busy} onClick={() => step('pickup')}>Mark picked up</button><button className="btn quiet" disabled={act.busy} onClick={() => step('release', 'Give this job back so another courier can take it?')}>Release job</button></>}
        {mine && r.status === 'picked_up' && <><button className="btn" disabled={act.busy} onClick={() => step('deliver')}>Mark delivered</button><button className="btn quiet" disabled={act.busy} onClick={() => step('fail', 'Mark this as not delivered? This lowers your reliability.')}>Could not deliver</button></>}
        {r.recipient.id === me.id && r.status === 'waiting' && <button className="btn quiet" disabled={act.busy} onClick={() => step('cancel', `Cancel ${r.title}? The servings go back on the board.`)}>Cancel</button>}
        {live && <button className="link" aria-pressed={map} onClick={() => setMap(!map)}>{map ? 'Hide map' : 'Show map'}</button>}
        <Problem text={act.error} />
      </footer>
    </article>
  )
}

export function Jobs() {
  const from = useApi<Rescue[]>('/jobs', ['rescues', 'listings'], true)
  return (
    <Page title="Open jobs" intro="Food with the least time left comes first.">
      <Loaded from={from}>
        {(list) => list.length
          ? <div className="tickets">{list.map((r) => <RescueTicket key={r.id} r={r} job />)}</div>
          : <Empty title="No jobs right now"><p>New ones appear here by themselves.</p></Empty>}
      </Loaded>
    </Page>
  )
}

const nextStep: Record<string, [string, string, string]> = {
  donor: ['When someone claims your food, you can follow it here.', '/app/new', 'Post food'],
  receiver: ['Food you claim shows up here.', '/app/board', 'See free food'],
  customer: ['Meals you order show up here.', '/app/board', 'Open the market'],
  courier: ['Jobs you take show up here.', '/app/jobs', 'See open jobs'],
  admin: ['Claimed food shows up here.', '/app/board', 'See all food'],
}

export function Rescues() {
  const me = useMe()
  const from = useApi<Rescue[]>('/rescues', ['rescues'], true)
  const [hint, to, label] = nextStep[me.role]
  return (
    <Page title={{ customer: 'My orders', courier: 'My deliveries', donor: 'Rescues', receiver: 'Rescues', admin: 'Rescues' }[me.role]}>
      <Loaded from={from}>
        {(list) => {
          const live = list.filter((r) => ['waiting', 'assigned', 'picked_up'].includes(r.status))
          const past = list.filter((r) => !live.includes(r))
          return (
            <>
              {live.length ? <div className="tickets">{live.map((r) => <RescueTicket key={r.id} r={r} />)}</div>
                : <Empty title="Nothing in progress"><p>{hint}</p><Link className="btn" to={to}>{label}</Link></Empty>}
              {past.length > 0 && <><h2>Finished</h2><ul className="rows">{past.map((r) => <li key={r.id}><span><b>{r.title}</b>, {plural(r.servings, 'serving')}</span><span>{when(r.updatedAt)}</span><b>{stageName[r.status]}</b></li>)}</ul></>}
            </>
          )
        }}
      </Loaded>
    </Page>
  )
}
