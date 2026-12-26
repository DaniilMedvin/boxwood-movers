import { api } from '../api/index.ts'
import { calculate } from '../api/price.ts'
import { Notice } from '../components/Notice.tsx'
import { Receipt } from '../components/Receipt.tsx'
import { useDate, useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { EXAMPLES } from '../utils/examples.ts'
import { toQuery } from '../utils/move.ts'
import { RATE_GROUPS } from '../utils/rateGroups.ts'
import { useLoad } from '../utils/useLoad.ts'

const EXAMPLE = EXAMPLES[2]!

export function TariffsPage() {
  const { t } = useLang()
  const date = useDate()
  const { data: tariff, error, reload } = useLoad('tariff', () => api.tariff())
  useTitle(t.nav.tariffs)

  const price = tariff && calculate(EXAMPLE, tariff.rates)
  return (
    <>
      <header className="page-head">
        <h1>{t.tariffs.title}</h1>
        <p>{t.tariffs.intro} {tariff && `${t.tariffs.since(date(tariff.createdAt))}.`}</p>
      </header>
      {error && <Notice error={error} onRetry={reload} />}
      {tariff && price ? (
        <div className="split">
          <div className="block rates">
            {RATE_GROUPS.map(([group, keys]) => (
              <section key={group}>
                <h2>{t.tariffs.groups[group]}</h2>
                <dl className="dotted">
                  {keys.map((key) => (
                    <div key={key}>
                      <dt>{t.tariffs.rates[key][0]}</dt>
                      <dd>
                        <b>{key === 'kmIncluded' ? tariff.rates[key] : t.money(tariff.rates[key])}</b> {t.tariffs.rates[key][1]}
                      </dd>
                    </div>
                  ))}
                  {group === 'stairs' && <div><dt>{t.tariffs.cargo[0]}</dt><dd><b>{t.tariffs.cargo[1]}</b></dd></div>}
                </dl>
              </section>
            ))}
          </div>
          <aside className="dark rates-example">
            <h2>{t.tariffs.exampleTitle}</h2>
            <p>{t.describe(EXAMPLE)}</p>
            <Receipt price={price} />
            <p className="total">{t.money(price.total)}</p>
            <A className="button" to={`/calculator${toQuery(EXAMPLE)}`}>{t.home.similar}</A>
          </aside>
        </div>
      ) : (
        !error && <div className="page-wait" aria-busy="true" />
      )}
    </>
  )
}
