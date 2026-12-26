import { useState } from 'react'
import { api } from '../api/index.ts'
import { calculate } from '../api/price.ts'
import { NEXT } from '../api/requestRules.ts'
import { ApiError, type MoveRequest, type RequestStatus, type Tariff } from '../api/types.ts'
import { Notice } from '../components/Notice.tsx'
import { Receipt } from '../components/Receipt.tsx'
import { useDate, useLang } from '../i18n/lang.ts'
import { useLoad } from '../utils/useLoad.ts'

type Tab = RequestStatus | 'all'
const TABS: Tab[] = ['all', 'new', 'confirmed', 'onTheWay', 'done', 'cancelled']

export function RequestsPage({ onExpired }: { onExpired: () => void }) {
  const { t } = useLang()
  const date = useDate()
  const { data, error, reload } = useLoad('requests', () => Promise.all([api.requests(), api.tariff()]))
  const [tab, setTab] = useState<Tab>('all')
  const [openId, setOpenId] = useState<number>()
  const [message, setMessage] = useState('')

  if (error?.status === 401) return <Notice error={error} onRetry={onExpired} />
  if (error) return <Notice error={error} onRetry={reload} />
  if (!data) return <div className="page-wait" aria-busy="true" />

  const [requests, tariff] = data
  const list = requests.filter((r) => tab === 'all' || r.status === tab)
  const open = list.find((r) => r.id === openId) ?? list[0]

  async function run(work: () => Promise<void>, success: string) {
    setMessage('')
    try {
      await work()
      setMessage(success)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onExpired()
      setMessage(t.errors[e instanceof ApiError ? e.code : 'unknown'])
    }
    reload()
  }

  return (
    <>
      <h1>{t.admin.requests}</h1>
      <div className="tabs">
        {TABS.map((value) => (
          <label key={value}>
            <input type="radio" name="tab" checked={tab === value} onChange={() => setTab(value)} />
            <span>{value === 'all' ? t.admin.all : t.admin.status[value]} <b>{requests.filter((r) => value === 'all' || r.status === value).length}</b></span>
          </label>
        ))}
      </div>
      <p className="admin-message" role="status">{message}</p>

      {!open && <p>{t.admin.empty}</p>}
      {open && (
        <div className="requests">
          <ul>
            {list.map((r) => (
              <li key={r.id}>
                <button type="button" aria-pressed={r.id === open.id} onClick={() => setOpenId(r.id)}>
                  <strong>{r.name}</strong>
                  <b>{t.money(r.price.total)}</b>
                  <span>{date(r.date, { day: 'numeric', month: 'long' })}</span>
                  <span data-status={r.status}>{t.admin.one[r.status]}</span>
                </button>
              </li>
            ))}
          </ul>
          <RequestDetails
            key={open.id}
            request={open}
            tariff={tariff}
            onMove={(status) => {
              // Заявка уйдёт в другую вкладку, но остаётся на экране, если открыты все
              setOpenId(open.id)
              void run(() => api.moveRequest(open.id, status), t.admin.moved(open.code, t.admin.one[status]))
            }}
            onNote={(note) => run(() => api.saveNote(open.id, note), t.admin.noteSaved)}
          />
        </div>
      )}
    </>
  )
}

type DetailsProps = { request: MoveRequest; tariff: Tariff; onMove: (status: RequestStatus) => void; onNote: (note: string) => void }

function RequestDetails({ request: r, tariff, onMove, onNote }: DetailsProps) {
  const { t } = useLang()
  const date = useDate()
  const [note, setNote] = useState(r.note)
  const today = calculate(r.move, tariff.rates).total

  return (
    <article className="request-card">
      <header>
        <h2>{r.name}</h2>
        <p>{r.code}, {t.admin.created.toLowerCase()} {date(r.createdAt, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</p>
      </header>
      {NEXT[r.status].length > 0 && (
        <div className="request-actions">
          {NEXT[r.status].map((status) => (
            <button key={status} type="button" className={status === 'cancelled' ? 'button button-quiet' : 'button'} onClick={() => onMove(status)}>{t.admin.action[status]}</button>
          ))}
        </div>
      )}
      <dl className="dotted">
        <div><dt>{t.admin.phone}</dt><dd><a href={`tel:${r.phone.replace(/[^+\d]/g, '')}`}>{r.phone}</a></dd></div>
        <div><dt>{t.admin.date}</dt><dd>{date(r.date)}</dd></div>
        <div><dt>{t.admin.move}</dt><dd>{t.describe(r.move)}</dd></div>
        {r.comment && <div><dt>{t.admin.comment}</dt><dd>{r.comment}</dd></div>}
      </dl>
      <section className="request-price">
        <h3>{t.admin.price}: {t.money(r.price.total)}</h3>
        <Receipt price={r.price} />
        {today !== r.price.total && <p>{t.admin.oldPrice(t.money(today))}</p>}
      </section>
      <form
        className="field"
        onSubmit={(e) => {
          e.preventDefault()
          onNote(note)
        }}
      >
        <label htmlFor="note">{t.admin.note}</label>
        <textarea id="note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="button button-quiet" type="submit" disabled={note.trim() === r.note}>{t.admin.saveNote}</button>
      </form>
    </article>
  )
}
