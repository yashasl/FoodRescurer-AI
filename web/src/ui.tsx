import type { ReactNode } from 'react'
import type { Listing, Urgency } from './api.ts'
import { dietName, lasts, rupees, storageName, when } from './format.ts'

const levelName = { critical: 'Critical', urgent: 'Urgent', normal: 'In good time' }

/** The bar every ticket carries: how much of the food's life is left. */
export function LifeBar({ cookedAt, bestBefore, urgency }: { cookedAt: number; bestBefore: number; urgency: Urgency }) {
  const share = Math.max(0, Math.min(1, (urgency.minutesLeft * 60_000) / (bestBefore - cookedAt || 1)))
  return (
    <div className={`life ${urgency.level}`}>
      <div className="life-track"><div style={{ width: `${share * 100}%` }} /></div>
      <p><strong>{lasts(urgency.minutesLeft)}</strong><span>{levelName[urgency.level]}</span></p>
    </div>
  )
}

const riskName = { low: 'No handling concerns found', moderate: 'Check before serving', higher: 'Higher risk: inspect carefully' }

export function ListingTicket({ l, children }: { l: Listing; children?: ReactNode }) {
  const closed = l.state !== 'open'
  return (
    <article className={`ticket ${closed ? 'closed' : l.urgency.level}`}>
      <header>
        <h3>{l.title}</h3>
        <p className="count"><b>{l.left}</b> of {l.servings} left</p>
      </header>
      {closed ? <p className="tag">{{ claimed: 'All claimed', expired: 'Past its time', withdrawn: 'Withdrawn', open: '' }[l.state]}</p> : <LifeBar {...l} />}
      <dl>
        <div><dt>Kitchen</dt><dd>{l.donor}</dd></div>
        <div><dt>Pickup</dt><dd>{l.address}{l.km > 0 && `, ${l.km}\u00a0km`}</dd></div>
        <div><dt>Food</dt><dd>{dietName[l.diet]}, {storageName[l.storage].toLowerCase()}</dd></div>
        <div><dt>Best before</dt><dd>{when(l.bestBefore)}</dd></div>
        <div><dt>Price</dt><dd>{l.mode === 'sell' ? `${rupees(l.pricePaise)} a serving` : 'Free'}</dd></div>
      </dl>
      {l.notes && <p className="notes">{l.notes}</p>}
      {!closed && (
        <details className={`risk ${l.safety.level}`}>
          <summary>{riskName[l.safety.level]}</summary>
          <ul>{l.safety.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          <p>Guidance only. Always inspect food before serving it.</p>
        </details>
      )}
      {children && <footer>{children}</footer>}
    </article>
  )
}

export const Problem = ({ text }: { text?: string }) => (text ? <p className="problem" role="alert">{text}</p> : null)

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3>{children}</div>
}

/** Shows an error, a loading line, or the loaded content. */
export function Loaded<T>({ from, children }: { from: { data?: T; error?: string; reload: () => void }; children: (data: T) => ReactNode }) {
  return (
    <>
      {from.error && <p className="problem" role="alert">{from.error} <button className="link" onClick={from.reload}>Try again</button></p>}
      {from.data !== undefined ? children(from.data) : !from.error && <p className="hint" aria-busy="true">Loading…</p>}
    </>
  )
}

export function Page({ title, intro, action, children }: { title: string; intro?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="page-head"><div><h1>{title}</h1>{intro && <p>{intro}</p>}</div>{action}</div>
      {children}
    </>
  )
}
