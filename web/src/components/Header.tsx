import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { isDemo } from '../api/index.ts'
import { useLang } from '../i18n/lang.ts'
import { A, LangSwitch, NavA } from '../i18n/links.tsx'
import { Logo } from './Logo.tsx'

export function Header() {
  const { t } = useLang()
  const { pathname } = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  // oxlint-disable-next-line react/set-state-in-effect -- перешли на страницу — меню закрывается
  useEffect(() => setIsOpen(false), [pathname])

  return (
    <header className="header">
      <A className="header-logo" to="/"><Logo /></A>
      <div className="utility">
        <A to="/track">{t.nav.track}</A>
        {isDemo && <A to="/admin">{t.admin.title}</A>}
        <LangSwitch />
      </div>
      <button type="button" className="menu-button" aria-expanded={isOpen} aria-controls="menu" onClick={() => setIsOpen(!isOpen)}>
        {t.menu}
      </button>
      <nav id="menu" className="nav" data-open={isOpen || undefined} aria-label={t.nav.main}>
        <NavA to="/calculator">{t.nav.calculator}</NavA>
        <NavA to="/services">{t.nav.services}</NavA>
        <NavA to="/tariffs">{t.nav.tariffs}</NavA>
        <NavA to="/faq">{t.nav.faq}</NavA>
        <NavA to="/contacts">{t.nav.contacts}</NavA>
      </nav>
    </header>
  )
}
