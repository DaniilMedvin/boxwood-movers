import { api } from '../api/index.ts'
import { calculate } from '../api/price.ts'
import { Hero } from '../components/Hero.tsx'
import { Notice } from '../components/Notice.tsx'
import { TrackForm } from '../components/TrackForm.tsx'
import { useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { asset } from '../utils/asset.ts'
import { EXAMPLES } from '../utils/examples.ts'
import { toQuery } from '../utils/move.ts'
import { useLoad } from '../utils/useLoad.ts'

// Третий пример, посчитанный по первому тарифу из seed/tariffs.json
const TICKET = { move: EXAMPLES[2]!, total: 10_900 }

export function HomePage() {
  const { t } = useLang()
  const { data: tariff, error, reload } = useLoad('tariff', () => api.tariff())
  useTitle()

  if (error) return <Notice error={error} onRetry={reload} />
  if (!tariff) return <div className="page-wait" aria-busy="true" />

  return (
    <>
      <h1 className="sr-only">{t.home.h1}</h1>
      <Hero rates={tariff.rates} />

      <div className="split">
        <section className="block">
          <h2>{t.home.examples}</h2>
          <ul className="examples">
            {EXAMPLES.map((move, i) => (
              <li key={i}>
                <h3>{t.home.exampleKind[move.kind]}, {t.rooms(move.kind, move.rooms)}</h3>
                <p>{t.describe(move)}</p>
                <strong>{t.money(calculate(move, tariff.rates).total)}</strong>
                <A to={`/calculator${toQuery(move)}`}>{t.home.similar}</A>
              </li>
            ))}
          </ul>
          <A className="button" to="/calculator">{t.home.own}</A>
        </section>
        <aside className="block pale">
          <h2>{t.home.aboutTitle}</h2>
          <p>{t.home.about}</p>
          <A to="/contacts">{t.home.aboutLink}</A>
        </aside>
      </div>

      <section className="why">
        <div className="why-head">
          <h2>{t.home.whyTitle}</h2>
          <div className="ticket">
            <p>{t.describe(TICKET.move)}</p>
            <dl>
              <div><dt>{t.home.ticketTotal}</dt><dd>{t.money(TICKET.total)}</dd></div>
              <div><dt>{t.home.ticketNote}</dt><dd>{t.money(calculate(TICKET.move, tariff.rates).total)}</dd></div>
            </dl>
          </div>
        </div>
        <ol>
          {t.home.why.map(([title, text]) => (
            <li key={title}><h3>{title}</h3><p>{text}</p></li>
          ))}
        </ol>
      </section>

      <section className="tiles" aria-label={t.services.title}>
        {t.services.items.map((s) => (
          <A key={s.image} to="/services" data-tone={s.tone}>
            <h2>{s.title}</h2>
            <img src={asset(`img/${s.image}.webp`)} alt="" width={1200} height={1000} loading="lazy" />
          </A>
        ))}
      </section>

      <div className="split">
        <section className="block">
          <h2>{t.home.faqTitle}</h2>
          <div className="faq">
            {t.faq.items.slice(0, 4).map(([question, answer]) => (
              <details key={question}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </div>
          <A to="/faq">{t.home.faqAll}</A>
        </section>
        <aside className="block pale">
          <h2>{t.home.trackTitle}</h2>
          <p>{t.home.trackText}</p>
          <TrackForm />
        </aside>
      </div>
    </>
  )
}
