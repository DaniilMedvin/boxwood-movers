import { useEffect } from 'react'
import { Link, NavLink, useLocation, type LinkProps, type NavLinkProps } from 'react-router'
import { DICTS, LangContext, pathIn, splitLang, useLang, type Lang } from './lang.ts'

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = lang
    document.querySelector('meta[name="description"]')?.setAttribute('content', DICTS[lang].description)
  }, [lang])
  return <LangContext value={lang}>{children}</LangContext>
}

export function A({ to, ...props }: LinkProps & { to: string }) {
  return <Link to={useLang().href(to)} {...props} />
}

export function NavA({ to, ...props }: NavLinkProps & { to: string }) {
  return <NavLink to={useLang().href(to)} {...props} />
}

// Та же страница и тот же расчёт на другом языке
export function LangSwitch() {
  const { lang, t } = useLang()
  const { pathname, search } = useLocation()
  const { path } = splitLang(pathname)
  return (
    <div className="langs" role="group" aria-label={t.langLabel}>
      {(['ru', 'en'] as const).map((code) => (
        <Link key={code} to={pathIn(code, path) + search} hrefLang={code} lang={code} aria-current={code === lang ? 'true' : undefined} aria-label={code === 'ru' ? 'Русский' : 'English'}>
          {code.toUpperCase()}
        </Link>
      ))}
    </div>
  )
}
