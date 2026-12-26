import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api } from '../api/index.ts'
import { ApiError, type Lift, type Move, type MoveKind, type Packing } from '../api/types.ts'
import { Choice } from '../components/Choice.tsx'
import { Field } from '../components/Field.tsx'
import { Notice } from '../components/Notice.tsx'
import { NumberInput } from '../components/NumberInput.tsx'
import { Receipt } from '../components/Receipt.tsx'
import { useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { asset } from '../utils/asset.ts'
import { checkContact, type Contact } from '../utils/checkContact.ts'
import { clamp, isoDate, LIMITS, parseMove, toQuery } from '../utils/move.ts'
import { useLoad } from '../utils/useLoad.ts'

const LIFTS: Lift[] = ['none', 'passenger', 'cargo']
const PACKINGS: Packing[] = ['none', 'materials', 'full']
const KINDS: MoveKind[] = ['flat', 'office']
const LAST = 6

export function CalculatorPage() {
  const { t } = useLang()
  const [query, setQuery] = useSearchParams()
  const move = parseMove(query)
  const step = clamp(Number(query.get('step')) || 1, [1, LAST])
  const quote = useLoad(toQuery(move), () => api.quote(move))
  const tariff = useLoad('tariff', () => api.tariff())

  const [contact, setContact] = useState<Contact>({ name: '', phone: '', date: '', comment: '', consent: false })
  const [badFields, setBadFields] = useState<string[]>([])
  const [error, setError] = useState<ApiError>()
  const [isSending, setIsSending] = useState(false)
  const [done, setDone] = useState<{ code: string; total: number }>()
  const heading = useRef<HTMLHeadingElement>(null)
  const isFirst = useRef(true)
  useTitle(t.nav.calculator)

  // Новый шаг: чтение с экрана и клавиатура начинают с его заголовка
  useEffect(() => {
    if (isFirst.current) isFirst.current = false
    else heading.current?.focus()
  }, [step, done])

  const update = (patch: Partial<Move>) => setQuery(`${toQuery({ ...move, ...patch })}&step=${step}`, { replace: true })
  const goTo = (next: number) => setQuery(`${toQuery(move)}&step=${next}`)

  async function submit() {
    const bad = checkContact(contact)
    setBadFields(bad)
    setError(undefined)
    if (bad.length) {
      document.querySelector<HTMLElement>(`[name="${bad[0]}"]`)?.focus()
      return
    }
    setIsSending(true)
    try {
      setDone(await api.create({ ...contact, move, expectedTotal: quote.data!.total }))
    } catch (e) {
      const failure = e instanceof ApiError ? e : new ApiError(500, 'unknown')
      setError(failure)
      setBadFields(failure.fields)
      if (failure.code === 'priceChanged') quote.reload()
    } finally {
      setIsSending(false)
    }
  }

  if (done) {
    return (
      <div className="contacts">
        <div className="contacts-picture" data-tone="green">
          <img src={asset(`img/${move.kind}-${move.rooms}.webp`)} alt={t.calc.alt(move.kind, move.rooms)} width={800} height={1120} />
        </div>
        <div className="dark">
          <h1 ref={heading} tabIndex={-1}>{t.calc.doneTitle}</h1>
          <p>{t.calc.doneNumber}</p>
          <p className="code">{done.code}</p>
          <p className="total">{t.money(done.total)}</p>
          <p>{t.calc.doneText}</p>
          <A className="button" to={`/track/${done.code}`}>{t.calc.doneLink}</A>
          <button type="button" className="link" onClick={() => { setDone(undefined); goTo(1) }}>{t.calc.again}</button>
        </div>
      </div>
    )
  }

  const total = quote.data && t.money(quote.data.total)
  const errorOf = (name: string) => (badFields.includes(name) ? t.calc.fields[name] : undefined)

  const place = (side: 'from' | 'to') => {
    const [floorKey, liftKey] = side === 'from' ? (['fromFloor', 'fromLift'] as const) : (['toFloor', 'toLift'] as const)
    const floor = move[floorKey]
    const lift = move[liftKey]
    return (
      <>
        <div className="calc-number">
          <span>{t.calc.floor}</span>
          <NumberInput key={side} label={t.calc.floor} value={floor} limits={LIMITS.floor} onChange={(value) => update({ [floorKey]: value })} />
        </div>
        {floor > 1 ? (
          <Choice label={t.calc.lift} name={liftKey} value={lift} onChange={(value) => update({ [liftKey]: value })} hint={t.calc.liftHint[lift]} options={LIFTS.map((value) => ({ value, label: t.lift[value] }))} />
        ) : (
          <p className="field-note">{t.calc.firstFloor}</p>
        )}
      </>
    )
  }

  const titles = [t.calc.kind, t.calc.fromTitle, t.calc.toTitle, t.calc.kmTitle, t.calc.packingTitle, t.calc.contactTitle]

  return (
    <>
      <h1 className="sr-only">{t.calc.title}</h1>
      <ol className="steps">
        {t.calc.steps.map((name, i) => (
          <li key={name}>
            <button type="button" aria-current={i + 1 === step ? 'step' : undefined} data-done={i + 1 < step || undefined} onClick={() => goTo(i + 1)}>{name}</button>
          </li>
        ))}
      </ol>
      <div className="calc">
        <form
          className="calc-form"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (step < LAST) goTo(step + 1)
            else void submit()
          }}
        >
          <p className="calc-step">{t.calc.stepOf(step, LAST)}</p>
          <h2 ref={heading} tabIndex={-1}>{titles[step - 1]}</h2>

          {step === 1 && (
            <>
              <Choice isLabelHidden label={t.calc.kind} name="kind" value={move.kind} onChange={(kind) => update({ kind })} options={KINDS.map((value) => ({ value, label: t.calc.kinds[value] }))} />
              <Choice label={t.calc.roomsLabel[move.kind]} name="rooms" value={move.rooms} onChange={(rooms) => update({ rooms })} hint={t.calc.roomsHint[move.kind]} options={[1, 2, 3, 4, 5].map((value) => ({ value, label: `${value}` }))} />
            </>
          )}
          {step === 2 && place('from')}
          {step === 3 && place('to')}
          {step === 4 && (
            <>
              <div className="calc-number">
                <span>{t.calc.km}</span>
                <NumberInput label={t.calc.km} value={move.km} limits={LIMITS.km} step={5} onChange={(km) => update({ km })} />
              </div>
              <div className="presets">
                {t.calc.kmPresets.map(([km, name]) => (
                  <button key={km} type="button" aria-pressed={move.km === km} onClick={() => update({ km })}>{name}, {km} {t.admin.unit}</button>
                ))}
              </div>
              {tariff.data && <p className="field-note">{t.calc.kmHint(tariff.data.rates.kmIncluded)}</p>}
            </>
          )}
          {step === 5 && (
            <Choice isLabelHidden label={t.calc.packingTitle} name="packing" value={move.packing} onChange={(packing) => update({ packing })} options={PACKINGS.map((value) => ({ value, label: t.calc.packing[value], hint: t.calc.packingHint[value] }))} />
          )}
          {step === LAST && (
            <>
              <div className="fields-row">
                <Field label={t.calc.name} name="name" error={errorOf('name')}>
                  {(control) => <input {...control} autoComplete="name" maxLength={80} value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} />}
                </Field>
                <Field label={t.calc.phone} name="phone" error={errorOf('phone')}>
                  {(control) => <input {...control} type="tel" autoComplete="tel" maxLength={20} placeholder="+380 00 000 00 00" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />}
                </Field>
              </div>
              <Field label={t.calc.date} name="date" error={errorOf('date')}>
                {(control) => <input {...control} type="date" min={isoDate(1)} max={isoDate(365)} value={contact.date} onChange={(e) => setContact({ ...contact, date: e.target.value })} />}
              </Field>
              <Field label={t.calc.comment} name="comment" error={errorOf('comment')} hint={t.calc.commentHint}>
                {(control) => <textarea {...control} rows={2} maxLength={1000} value={contact.comment} onChange={(e) => setContact({ ...contact, comment: e.target.value })} />}
              </Field>
              <div className="field" data-error={errorOf('consent') ? true : undefined}>
                <label className="check">
                  <input type="checkbox" name="consent" aria-invalid={errorOf('consent') ? true : undefined} aria-describedby="consent-note" checked={contact.consent} onChange={(e) => setContact({ ...contact, consent: e.target.checked })} />
                  {t.calc.consent}
                </label>
                <p className="field-note" id="consent-note">{errorOf('consent')}</p>
              </div>
            </>
          )}

          {error && <Notice error={error} />}
          <div className="calc-buttons">
            {step > 1 && <button type="button" className="button button-quiet" onClick={() => goTo(step - 1)}>{t.calc.back}</button>}
            {step < LAST ? (
              <button type="submit" className="button">{t.calc.next}</button>
            ) : (
              <button type="submit" className="button" disabled={isSending || quote.loading || !quote.data}>{isSending ? t.calc.sending : t.calc.submit(total ?? '')}</button>
            )}
          </div>
        </form>

        <div className="calc-picture" data-tone={move.kind === 'flat' ? 'green' : 'blue'}>
            <img src={asset(`img/${move.kind}-${move.rooms}.webp`)} alt={t.calc.alt(move.kind, move.rooms)} width={800} height={1120} />
          </div>
          <aside className="dark calc-total">
            {quote.error ? (
              <Notice error={quote.error} onRetry={quote.reload} />
            ) : (
              <>
                <p>{t.calc.total}</p>
                <p className="total" role="status">{total ?? '…'}</p>
                {quote.data && <Receipt price={quote.data} />}
                <p className="calc-fixed">{t.calc.fixed}</p>
              </>
            )}
          </aside>
      </div>
    </>
  )
}
