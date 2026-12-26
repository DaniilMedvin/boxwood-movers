import { useLang, useTitle } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'

export function FaqPage() {
  const { t } = useLang()
  useTitle(t.nav.faq)
  return (
    <>
      <header className="page-head"><h1>{t.faq.title}</h1></header>
      <div className="split">
        <div className="block faq">
          {t.faq.items.map(([question, answer], i) => (
            <details key={question} open={i === 0}><summary>{question}</summary><p>{answer}</p></details>
          ))}
        </div>
        <aside className="block pale">
          <p>{t.faq.more}</p>
          <A to="/contacts">{t.nav.contacts}</A>
        </aside>
      </div>
    </>
  )
}
