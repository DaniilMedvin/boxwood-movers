import { useState } from 'react'
import { api } from '../api/index.ts'
import { calculate } from '../api/price.ts'
import { ApiError, type Rates, type Tariff } from '../api/types.ts'
import { Field } from '../components/Field.tsx'
import { Notice } from '../components/Notice.tsx'
import { useDate, useLang } from '../i18n/lang.ts'
import { EXAMPLES } from '../utils/examples.ts'
import { RATE_GROUPS } from '../utils/rateGroups.ts'
import { useLoad } from '../utils/useLoad.ts'

export function TariffsPage({ onExpired }: { onExpired: () => void }) {
  const { data: tariffs, error, reload } = useLoad('tariffs', () => api.tariffs())
  if (error?.status === 401) return <Notice error={error} onRetry={onExpired} />
  if (error) return <Notice error={error} onRetry={reload} />
  if (!tariffs) return <div className="page-wait" aria-busy="true" />
  return <Editor tariffs={tariffs} onSaved={reload} onExpired={onExpired} />
}

const KEYS = RATE_GROUPS.flatMap(([, keys]) => keys)
const isValid = (key: keyof Rates, text: string) => /^\d+$/.test(text) && Number(text) <= (key === 'kmIncluded' ? 1000 : 1_000_000)

function Editor({ tariffs, onSaved, onExpired }: { tariffs: Tariff[]; onSaved: () => void; onExpired: () => void }) {
  const { t } = useLang()
  const date = useDate()
  const current = tariffs[0]!
  const [draft, setDraft] = useState(() => Object.fromEntries(KEYS.map((key) => [key, `${current.rates[key]}`])) as Record<keyof Rates, string>)
  const [message, setMessage] = useState('')

  const bad = KEYS.filter((key) => !isValid(key, draft[key]))
  // Пока в поле ошибка, для сравнения берём прежнюю ставку
  const rates = Object.fromEntries(KEYS.map((key) => [key, bad.includes(key) ? current.rates[key] : Number(draft[key])])) as Rates
  const isSame = KEYS.every((key) => rates[key] === current.rates[key])

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (bad.length) return document.querySelector<HTMLElement>(`[name="${bad[0]}"]`)?.focus()
    if (isSame) return setMessage(t.admin.tariffSame)
    setMessage('')
    try {
      await api.saveTariff(rates)
      setMessage(t.admin.tariffSaved)
      onSaved()
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return onExpired()
      setMessage(t.errors[e instanceof ApiError ? e.code : 'unknown'])
    }
  }

  return (
    <>
      <h1>{t.admin.tariffs}</h1>
      <p className="admin-intro">{t.admin.tariffIntro}</p>
      <div className="tariff-editor">
        <form onSubmit={save} noValidate>
          {RATE_GROUPS.map(([group, keys]) => (
            <fieldset key={group}>
              <legend>{t.tariffs.groups[group]}</legend>
              {keys.map((key) => (
                <Field key={key} label={`${t.tariffs.rates[key][0]}, ${key === 'kmIncluded' ? '' : '₴ '}${t.tariffs.rates[key][1]}`} name={key} error={bad.includes(key) ? (key === 'kmIncluded' ? t.admin.kmError : t.admin.rateError) : undefined}>
                  {(control) => <input {...control} inputMode="numeric" value={draft[key]} onChange={(e) => setDraft({ ...draft, [key]: e.target.value.trim() })} />}
                </Field>
              ))}
            </fieldset>
          ))}
          <button className="button" type="submit">{t.admin.saveTariff}</button>
          <p className="admin-message" role="status">{message}</p>
        </form>
        <aside>
          <section className="pale block">
            <h2>{t.admin.preview}</h2>
            <table>
              <thead><tr><td /><th scope="col">{t.admin.was}</th><th scope="col">{t.admin.will}</th></tr></thead>
              <tbody>
                {EXAMPLES.map((move, i) => {
                  const [was, will] = [calculate(move, current.rates).total, calculate(move, rates).total]
                  return (
                    <tr key={i}>
                      <th scope="row">{t.home.exampleKind[move.kind]}, {t.rooms(move.kind, move.rooms)}</th>
                      <td>{t.money(was)}</td>
                      <td data-changed={was !== will || undefined}>{t.money(will)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </section>
          <section className="history">
            <h2>{t.admin.history}</h2>
            <ol className="dotted">
              {tariffs.map((tariff, i) => (
                <li key={tariff.id}>№ {tariff.id}, {date(tariff.createdAt)}{i === 0 && <b> {t.admin.current}</b>}</li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </>
  )
}
