import { useParams } from 'react-router'
import { api } from '../api/index.ts'
import type { PublicRequest, RequestStatus } from '../api/types.ts'
import { Notice } from '../components/Notice.tsx'
import { Receipt } from '../components/Receipt.tsx'
import { TrackForm } from '../components/TrackForm.tsx'
import { useDate, useLang, useTitle } from '../i18n/lang.ts'
import { useLoad } from '../utils/useLoad.ts'

const PATH: RequestStatus[] = ['new', 'confirmed', 'onTheWay', 'done']

export function TrackPage() {
  const { t } = useLang()
  const { code } = useParams()
  useTitle(t.track.title)
  return (
    <>
      <header className="page-head track-head">
        <h1>{t.track.title}</h1>
        <TrackForm key={code} code={code} />
      </header>
      {code && <Result key={code} code={code} />}
    </>
  )
}

function Result({ code }: { code: string }) {
  const { data, error, reload } = useLoad(code, () => api.track(code))
  if (error) return <Notice error={error} onRetry={error.status === 404 ? undefined : reload} />
  return data ? <RequestStatusView request={data} /> : <div className="page-wait" aria-busy="true" />
}

function RequestStatusView({ request: r }: { request: PublicRequest }) {
  const { t } = useLang()
  const date = useDate()
  const time: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }
  const steps = r.status === 'cancelled' ? r.history.map((h) => h.status) : PATH

  return (
    <div className="split" role="status">
      <section className="block">
        <h2>{t.track.status[r.status]}</h2>
        <p>{t.track.statusText[r.status]}</p>
        <ol className="timeline">
          {steps.map((status) => {
            const step = r.history.find((h) => h.status === status)
            return (
              <li key={status} data-done={step ? true : undefined} aria-current={status === r.status ? 'step' : undefined}>
                <b>{t.track.status[status]}</b>
                {step && <time dateTime={step.at}>{date(step.at, time)}</time>}
              </li>
            )
          })}
        </ol>
      </section>
      <aside className="dark">
        <p className="code">{r.code}</p>
        <p>{t.describe(r.move)}</p>
        <p>{t.track.date}: {date(r.date)}</p>
        <Receipt price={r.price} />
        <p className="total">{t.money(r.price.total)}</p>
        <p>{t.track.keeps}</p>
      </aside>
    </div>
  )
}
