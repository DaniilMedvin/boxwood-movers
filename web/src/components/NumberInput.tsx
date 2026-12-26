import { useState } from 'react'
import { useLang } from '../i18n/lang.ts'
import { clamp } from '../utils/move.ts'

type Props = { label: string; value: number; limits: readonly [number, number]; step?: number; onChange: (value: number) => void }

export function NumberInput({ label, value, limits, step = 1, onChange }: Props) {
  const { t } = useLang()
  // Пока печатают, поле может быть пустым; в расчёт уходит только число в границах
  const [draft, setDraft] = useState<string>()
  const set = (next: number) => {
    setDraft(undefined)
    onChange(clamp(next, limits))
  }

  return (
    <div className="number" role="group" aria-label={label}>
      <button type="button" aria-label={t.calc.less} disabled={value <= limits[0]} onClick={() => set(value - step)}>−</button>
      <input
        inputMode="numeric"
        aria-label={label}
        value={draft ?? value}
        onChange={(e) => {
          const text = e.target.value.replace(/\D/g, '').slice(0, 4)
          setDraft(text)
          if (text && clamp(Number(text), limits) === Number(text)) onChange(Number(text))
        }}
        onBlur={() => draft !== undefined && set(draft ? Number(draft) : value)}
      />
      <button type="button" aria-label={t.calc.more} disabled={value >= limits[1]} onClick={() => set(value + step)}>+</button>
    </div>
  )
}
