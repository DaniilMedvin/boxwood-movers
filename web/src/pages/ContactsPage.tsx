import { useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { asset } from '../utils/asset.ts'

export function ContactsPage() {
  const { t } = useLang()
  useTitle(t.nav.contacts)
  return (
    <>
      <div className="contacts">
        <div className="contacts-picture" data-tone="yellow">
          <img src={asset('img/hare-0.webp')} alt={t.contacts.alt} width={800} height={1120} />
        </div>
        <div className="dark">
          <h1>{t.contacts.title}</h1>
          <dl className="dotted">
            {t.contacts.rows.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value.includes('@') ? <a href={`mailto:${value}`}>{value}</a> : value.startsWith('+') ? <a href={`tel:${value.replace(/\s/g, '')}`}>{value}</a> : value}</dd>
              </div>
            ))}
          </dl>
          <p>{t.contacts.text}</p>
          <A className="button" to="/calculator">{t.tariffs.cta}</A>
        </div>
      </div>
      <section className="block pale area">
        <h2>{t.contacts.area}</h2>
        <p>{t.contacts.areaText}</p>
      </section>
    </>
  )
}
