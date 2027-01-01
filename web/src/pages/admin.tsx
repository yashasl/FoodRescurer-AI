import { api, useAction, useApi, type Role } from '../api.ts'
import { dietName, plural, roleName } from '../format.ts'
import { useMe } from '../session.tsx'
import { Loaded, Page, Problem } from '../ui.tsx'

interface Stats {
  people: { role: Role; n: number }[]; open: number; pressing: number; unmet: number; waiting: number; failed: number
  sales: number; donations: number; impact: { rescues: number; servings: number; kg: number; co2Kg: number }
  daily: { day: string; servings: number }[]; byDiet: Record<string, number>; patterns: string[]
}

export function Overview() {
  const from = useApi<Stats>('/admin/overview', ['listings', 'rescues'], true)
  return (
    <Page title="Overview">
      <Loaded from={from}>
        {(s) => {
          const top = Math.max(1, ...s.daily.map((d) => d.servings))
          const diets = Object.entries(s.byDiet).sort((a, b) => b[1] - a[1])
          const most = Math.max(1, ...diets.map((d) => d[1]))
          return (
            <>
              <section className="tally">
                <p><b>{s.open}</b> open listings, {s.pressing} pressing</p>
                <p><b>{s.waiting}</b> waiting for a courier</p>
                <p><b>{s.unmet}</b> {s.unmet === 1 ? 'request' : 'requests'} without food</p>
                <p><b>{s.failed}</b> not delivered</p>
              </section>
              {s.patterns.length > 0 && <section className="card"><h2>What stands out</h2><ul>{s.patterns.map((p) => <li key={p}>{p}</li>)}</ul></section>}
              <div className="split">
                <section className="card">
                  <h2>Servings delivered, last 14 days</h2>
                  <div className="bars" role="img" aria-label={s.daily.map((d) => `${d.day}: ${d.servings}`).join(', ')}>
                    {s.daily.map((d) => <div key={d.day} title={`${d.day}: ${plural(d.servings, 'serving')}`}><b>{d.servings || ''}</b><i style={{ height: `${(d.servings / top) * 80}%` }} /><span>{Number(d.day.slice(8))}</span></div>)}
                  </div>
                </section>
                <section className="card">
                  <h2>By diet</h2>
                  <ul className="parts-list">{diets.map(([d, n]) => <li key={d}><span>{dietName[d]}</span><meter min={0} max={most} value={n}>{n}</meter><b>{n}</b></li>)}</ul>
                  <h2>All time</h2>
                  <p>{plural(s.impact.servings, 'serving')} in {plural(s.impact.rescues, 'rescue')}: {plural(s.donations, 'donation')} and {plural(s.sales, 'sale')}.</p>
                  <p>About {s.impact.kg} kg of food, or {s.impact.co2Kg} kg of CO₂e.</p>
                  <p className="hint">Estimates: 0.3 kg a serving, 2.5 kg CO₂e a kilogram.</p>
                  <h2>People</h2>
                  <p>{s.people.map((p) => `${roleName[p.role]} ${p.n}`).join(', ')}</p>
                </section>
              </div>
            </>
          )
        }}
      </Loaded>
    </Page>
  )
}

interface Person { id: number; name: string; org: string; email: string; role: Role; reliability: number; active: number; joinedAt: number }

export function People() {
  const me = useMe()
  const from = useApi<Person[]>('/admin/people')
  const act = useAction()
  const set = (p: Person) => {
    if (p.active && !confirm(`Pause ${p.name}? They are signed out and their food is hidden.`)) return
    void act.run(async () => {
      await api(`/admin/people/${p.id}/active`, 'POST', { active: !p.active })
      await from.reload()
    })
  }
  return (
    <Page title="People">
      <Problem text={act.error} />
      <Loaded from={from}>
        {(list) => (
          <div className="scroll">
            <table>
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Reliability</th><th>Joined</th><th>Account</th></tr></thead>
              <tbody>{list.map((p) => (
                <tr key={p.id} className={p.active ? '' : 'off'}>
                  <td>{p.name}{p.org && <small>{p.org}</small>}</td><td>{p.email}</td><td>{roleName[p.role]}</td>
                  <td>{p.reliability.toFixed(1)}</td><td>{new Date(p.joinedAt).toLocaleDateString('en-IN')}</td>
                  <td>{p.id === me.id ? 'You' : <button className="link" disabled={act.busy} onClick={() => set(p)}>{p.active ? 'Pause' : 'Restore'}</button>}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Loaded>
    </Page>
  )
}
