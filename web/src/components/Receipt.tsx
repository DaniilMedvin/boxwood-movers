import type { Price } from '../api/types.ts'
import { useLang } from '../i18n/lang.ts'

export function Receipt({ price }: { price: Price }) {
  const { t } = useLang()
  return (
    <dl className="receipt">
      {price.lines.map((line) => (
        <div key={line.code}>
          <dt>{t.calc.lines[line.code]}</dt>
          <dd>{line.amount ? t.money(line.amount) : t.calc.free}</dd>
        </div>
      ))}
    </dl>
  )
}
