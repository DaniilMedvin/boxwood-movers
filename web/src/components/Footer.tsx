import { useLang } from '../i18n/lang.ts'
import { A } from '../i18n/links.tsx'

export function Footer() {
  const { t } = useLang()
  return (
    <footer className="footer">
      <p>{t.footer.note}</p>
      <A to="/admin">{t.footer.staff}</A>
    </footer>
  )
}
