import { useState } from 'react'
import { useNavigate } from 'react-router'
import { isDemo } from '../api/index.ts'
import { normalizeCode } from '../api/requestRules.ts'
import { useLang } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { Field } from './Field.tsx'

// Заявка из seed/requests.json
const SAMPLE = 'BXWD-2026'

export function TrackForm({ code = '' }: { code?: string }) {
  const { t, href } = useLang()
  const navigate = useNavigate()
  const [value, setValue] = useState(code)
  const [isEmpty, setIsEmpty] = useState(false)

  return (
    <form
      className="track-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        const clean = normalizeCode(value)
        setIsEmpty(!clean)
        if (clean) navigate(href(`/track/${clean}`))
      }}
    >
      <Field label={t.track.label} name="code" error={isEmpty ? t.track.empty : undefined} hint={t.track.hint}>
        {(control) => (
          <input {...control} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={20} placeholder={t.track.placeholder} value={value} onChange={(e) => setValue(e.target.value)} />
        )}
      </Field>
      <button className="button" type="submit">{t.track.button}</button>
      {isDemo && <p className="track-sample">{t.track.demo} <A to={`/track/${SAMPLE}`}>{SAMPLE}</A></p>}
    </form>
  )
}
