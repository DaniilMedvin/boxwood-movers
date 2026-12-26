import { useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'
import { asset } from '../utils/asset.ts'

export function NotFoundPage() {
  const { t } = useLang()
  useTitle(t.notFound.title)
  return (
    <div className="contacts">
      <div className="contacts-picture" data-tone="blue">
        <img src={asset('img/none-0.webp')} alt="" width={800} height={1120} />
      </div>
      <div className="dark">
        <h1>{t.notFound.title}</h1>
        <p>{t.notFound.text}</p>
        <A className="button" to="/calculator">{t.notFound.link}</A>
      </div>
    </div>
  )
}
