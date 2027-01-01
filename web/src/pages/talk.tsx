import { useEffect, useRef, useState, type FormEvent } from 'react'
import { NavLink, useParams } from 'react-router-dom'
import { api, useAction, useApi, type Role } from '../api.ts'
import { roleName, when } from '../format.ts'
import { useMe } from '../session.tsx'
import { Empty, Loaded, Page, Problem } from '../ui.tsx'

interface Thread { id: number; name: string; role: Role; unread: number; last: string | null; lastAt: number | null }
interface Talk { person: { id: number; name: string; role: Role }; messages: { id: number; mine: boolean; body: string; at: number }[] }

function Conversation({ id }: { id: string }) {
  const from = useApi<Talk>(`/threads/${id}`, ['messages'])
  const act = useAction()
  const [body, setBody] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const count = from.data?.messages.length
  useEffect(() => end.current?.scrollIntoView({ block: 'nearest' }), [count])
  const send = (e: FormEvent) => {
    e.preventDefault()
    void act.run(async () => {
      await api(`/threads/${id}`, 'POST', { body })
      setBody('')
      await from.reload()
    })
  }
  return (
    <section className="talk">
      <Loaded from={from}>
        {(t) => (
          <>
            <h2>{t.person.name} <small>{roleName[t.person.role]}</small></h2>
            <div className="log" role="log" aria-label="Messages">
              {t.messages.length ? t.messages.map((m) => <p key={m.id} className={m.mine ? 'mine' : ''}>{m.body}<time>{when(m.at)}</time></p>) : <p className="hint">Say hello to start.</p>}
              <div ref={end} />
            </div>
            <form onSubmit={send}>
              <input aria-label="Message" value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} required />
              <button className="btn" disabled={act.busy}>Send</button>
            </form>
            <Problem text={act.error} />
          </>
        )}
      </Loaded>
    </section>
  )
}

export function Messages() {
  const { id } = useParams()
  const from = useApi<Thread[]>('/threads', ['messages', 'rescues'])
  return (
    <Page title="Messages">
      <div className={`inbox ${id ? 'open' : ''}`}>
        <Loaded from={from}>
          {(list) => list.length ? (
            <nav aria-label="People">
              {list.map((t) => <NavLink key={t.id} to={`/app/messages/${t.id}`}><b>{t.name}{t.unread > 0 && <i className="badge">{t.unread}</i>}</b><span>{t.last ?? roleName[t.role]}</span></NavLink>)}
            </nav>
          ) : !id && <Empty title="No conversations yet"><p>You can message people once you share a rescue with them.</p></Empty>}
        </Loaded>
        {id && <Conversation key={id} id={id} />}
      </div>
    </Page>
  )
}

const starters: Record<Role, string[]> = {
  donor: ['What needs attention now?', 'How should I store hot food?', 'How does the cook planner work?'],
  receiver: ['What is available now?', 'How are matches scored?', 'How do I cancel a claim?'],
  customer: ['What is available now?', 'How do I pay?', 'Is surplus food safe to eat?'],
  courier: ['Are there jobs waiting?', 'What if I cannot deliver?', 'What does critical mean?'],
  admin: ['How are we doing?', 'How are matches scored?', 'What does urgent mean?'],
}

export function Assistant() {
  const me = useMe()
  const act = useAction()
  const [question, setQuestion] = useState('')
  const [log, setLog] = useState<{ q: string; a: string; byModel: boolean }[]>([])
  const ask = (q: string) =>
    act.run(async () => {
      const r = await api<{ answer: string; byModel: boolean }>('/assistant', 'POST', { question: q })
      setLog((l) => [...l, { q, a: r.answer, byModel: r.byModel }])
      setQuestion('')
    })
  return (
    <Page title="Assistant" intro="Ask about food near you, how things work, or safe handling.">
      <section className="talk card">
        <div className="log" role="log" aria-label="Answers">
          {log.map((x, i) => <div key={i}><p className="mine">{x.q}</p><p>{x.a}<time>{x.byModel ? 'Written by the local AI model' : 'From live data and platform rules'}</time></p></div>)}
          {!log.length && <div className="starters">{starters[me.role].map((s) => <button key={s} className="btn quiet" disabled={act.busy} onClick={() => ask(s)}>{s}</button>)}</div>}
        </div>
        <form onSubmit={(e) => { e.preventDefault(); void ask(question) }}>
          <input aria-label="Your question" value={question} onChange={(e) => setQuestion(e.target.value)} minLength={2} maxLength={500} required />
          <button className="btn" disabled={act.busy}>{act.busy ? 'Thinking…' : 'Ask'}</button>
        </form>
        <Problem text={act.error} />
      </section>
    </Page>
  )
}
