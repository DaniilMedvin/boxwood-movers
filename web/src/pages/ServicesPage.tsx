import { useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { asset } from '../utils/asset.ts'

export function ServicesPage() {
  const { t } = useLang()
  useTitle(t.nav.services)
  return (
    <>
      <header className="page-head">
        <h1>{t.services.title}</h1>
        <p>{t.services.intro}</p>
      </header>
      {t.services.items.map((s) => (
        <section className="service" key={s.image}>
          <div className="service-picture" data-tone={s.tone}>
            <img src={asset(`img/${s.image}.webp`)} alt="" width={1200} height={1000} />
          </div>
          <div className="service-text">
            <h2>{s.title}</h2>
            <p>{s.text}</p>
            <ul className="dotted">{s.list.map((item) => <li key={item}>{item}</li>)}</ul>
            <A to={s.to}>{s.link}</A>
          </div>
        </section>
      ))}
      <section className="block pale not">
        <h2>{t.services.notTitle}</h2>
        <ul className="dotted">{t.services.not.map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
    </>
  )
}
