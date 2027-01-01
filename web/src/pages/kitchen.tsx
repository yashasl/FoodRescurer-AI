import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api, useAction, useApi, type Listing, type Safety, type Urgency } from '../api.ts'
import { fromInput, lasts, toInput } from '../format.ts'
import { PlaceField, type Place } from '../map.tsx'
import { useMe } from '../session.tsx'
import { Empty, ListingTicket, Loaded, Page, Problem } from '../ui.tsx'

export function Kitchen() {
  const mine = useApi<Listing[]>('/listings', ['listings'], true)
  const act = useAction()
  const withdraw = (l: Listing) => {
    if (confirm(`Withdraw ${l.title}? Nobody else will be able to claim it.`)) void act.run(() => api(`/listings/${l.id}`, 'DELETE'))
  }
  return (
    <Page title="My food" action={<Link className="btn" to="/app/new">Post food</Link>}>
      <Problem text={act.error} />
      <Loaded from={mine}>
        {(list) => {
          const open = list.filter((l) => l.state === 'open')
          const past = list.filter((l) => l.state !== 'open')
          return (
            <>
              {open.length ? (
                <div className="tickets">
                  {open.map((l) => (
                    <ListingTicket key={l.id} l={l}>
                      <p>{l.urgency.action}</p>
                      <button className="btn quiet" disabled={act.busy} onClick={() => withdraw(l)}>Withdraw</button>
                    </ListingTicket>
                  ))}
                </div>
              ) : <Empty title="Nothing on offer right now"><p>Post surplus food as soon as service ends. Every hour counts.</p></Empty>}
              {past.length > 0 && <><h2>Earlier</h2><div className="tickets">{past.slice(0, 9).map((l) => <ListingTicket key={l.id} l={l} />)}</div></>}
            </>
          )
        }}
      </Loaded>
    </Page>
  )
}

interface Assessment { urgency: Urgency; safety: Safety; note: string }

export function NewListing() {
  const me = useMe()
  const go = useNavigate()
  const act = useAction()
  const [f, setF] = useState({
    title: '', diet: 'veg', storage: 'hot', servings: '', mode: 'donate', price: '', notes: '',
    cookedAt: toInput(Date.now() - 3600_000), bestBefore: toInput(Date.now() + 4 * 3600_000),
  })
  const [place, setPlace] = useState<Place>({ address: me.address, lat: me.lat, lng: me.lng })
  const [elsewhere, setElsewhere] = useState(false)
  const [check, setCheck] = useState<Assessment | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  const { title, diet, storage, cookedAt, bestBefore } = f
  useEffect(() => {
    let stale = false
    const timer = setTimeout(async () => {
      const draft = { title, diet, storage, cookedAt: fromInput(cookedAt), bestBefore: fromInput(bestBefore) }
      const result = title.trim().length > 1 && draft.cookedAt && draft.bestBefore
        ? await api<Assessment>('/assess', 'POST', draft).catch(() => null)
        : null
      if (!stale) setCheck(result)
    }, 400)
    return () => {
      stale = true
      clearTimeout(timer)
    }
  }, [title, diet, storage, cookedAt, bestBefore])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void act.run(async () => {
      await api('/listings', 'POST', {
        title, diet, storage, mode: f.mode, notes: f.notes, servings: Number(f.servings),
        cookedAt: fromInput(cookedAt), bestBefore: fromInput(bestBefore),
        pricePaise: f.mode === 'sell' ? Math.round(Number(f.price) * 100) : 0,
        ...(elsewhere ? place : { address: me.address, lat: me.lat, lng: me.lng }),
      })
      go('/app/kitchen')
    })
  }
  return (
    <Page title="Post food">
      <div className="split">
        <form className="card" onSubmit={submit}>
          <label className="field">What is it?<input value={title} onChange={set('title')} required minLength={2} maxLength={100} placeholder="Vegetable pulao" /></label>
          <div className="pair">
            <label className="field">Diet<select value={diet} onChange={set('diet')}><option value="veg">Vegetarian</option><option value="vegan">Vegan</option><option value="non_veg">Non-veg</option><option value="mixed">Mixed</option></select></label>
            <label className="field">Kept<select value={storage} onChange={set('storage')}><option value="hot">Hot</option><option value="room">At room temperature</option><option value="chilled">Chilled</option><option value="frozen">Frozen</option></select></label>
            <label className="field">Cooked at<input type="datetime-local" value={cookedAt} onChange={set('cookedAt')} required /></label>
            <label className="field">Best before<input type="datetime-local" value={bestBefore} onChange={set('bestBefore')} required /></label>
            <label className="field">Servings<input type="number" min={1} max={5000} value={f.servings} onChange={set('servings')} required /></label>
            <label className="field">Offer<select value={f.mode} onChange={set('mode')}><option value="donate">Free, for organisations</option><option value="sell">Low price, for customers</option></select></label>
            {f.mode === 'sell' && <label className="field">Price per serving (₹)<input type="number" min={1} max={10000} step="0.01" value={f.price} onChange={set('price')} required /></label>}
          </div>
          <label className="field">Notes, such as allergens<textarea value={f.notes} onChange={set('notes')} maxLength={500} rows={2} /></label>
          <label className="check"><input type="checkbox" checked={elsewhere} onChange={(e) => setElsewhere(e.target.checked)} />Pick up somewhere other than {me.address}</label>
          {elsewhere && <PlaceField value={place} onChange={setPlace} />}
          <Problem text={act.error} />
          <button className="btn" disabled={act.busy}>Post food</button>
        </form>
        <aside className="card" aria-live="polite">
          <h2>Before you post</h2>
          {check ? (
            <>
              <p className={`level ${check.urgency.level}`}><b>{lasts(check.urgency.minutesLeft)}</b> {check.urgency.action}</p>
              {check.safety.reasons.length ? <ul>{check.safety.reasons.map((r) => <li key={r}>{r}</li>)}</ul> : <p>No handling concerns found from these details.</p>}
              <p className="hint">{check.note}</p>
            </>
          ) : <p className="hint">Name the food and set its times to see how urgent it is and what to watch for.</p>}
        </aside>
      </div>
    </Page>
  )
}

interface Plan { servings: number; day: string; steps: { label: string; value: number }[]; history: number; advice: string | null }

export function Planner() {
  const me = useMe()
  const act = useAction()
  const [plan, setPlan] = useState<Plan | null>(null)
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    void act.run(async () =>
      setPlan(await api<Plan>('/plan', 'POST', {
        date: f.date, guests: f.guests ? Number(f.guests) : undefined, usual: f.usual ? Number(f.usual) : undefined,
      })),
    )
  }
  return (
    <Page title="Cook planner" intro="Cook closer to what you need, so less is left over.">
      <div className="split">
        <form className="card" onSubmit={submit}>
          <label className="field">Day<input name="date" type="date" required defaultValue={toInput(Date.now() + 86_400_000).slice(0, 10)} /></label>
          <label className="field">Guests you expect, if you know<input name="guests" type="number" min={1} max={5000} /></label>
          <label className="field">Guests on a usual day<input name="usual" type="number" min={1} max={5000} defaultValue={me.avgCovers || ''} /></label>
          <Problem text={act.error} />
          <button className="btn" disabled={act.busy}>Plan servings</button>
        </form>
        {plan && (
          <section className="card" aria-live="polite">
            <h2>Cook {plan.servings} servings</h2>
            <table className="sum"><tbody>
              {plan.steps.map((s, i) => <tr key={s.label}><th scope="row">{s.label}</th><td>{i && s.value > 0 ? '+' : ''}{s.value}</td></tr>)}
              <tr className="total"><th scope="row">Total</th><td>{plan.servings}</td></tr>
            </tbody></table>
            {plan.advice && <p>{plan.advice}</p>}
            <p className="hint">{plan.history >= 2 ? `Uses your surplus from ${plan.history} recent ${plan.day}s.` : `Your own ${plan.day} surplus is added once you have posted on two of them.`} This is an estimate.</p>
          </section>
        )}
      </div>
    </Page>
  )
}
