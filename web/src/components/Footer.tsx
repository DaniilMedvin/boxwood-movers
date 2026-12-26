import { isDemo } from '../api/index.ts'
import { useLang } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'

export function Footer() {
  const { t } = useLang()
  return (
    <footer className="footer">
      <p>{t.footer.note} {isDemo && t.footer.demo}</p>
      <A to="/admin">{t.footer.staff}</A>
    </footer>
  )
}
