import { createContext, useContext, useEffect } from 'react'
import { en } from './en.ts'
import { ru, type Dict } from './ru.ts'

export type Lang = 'ru' | 'en'

export const DICTS: Record<Lang, Dict> = { ru, en }
export const LangContext = createContext<Lang>('ru')

// Русский живёт в корне, английский — в /en
export const pathIn = (lang: Lang, path: string) => (lang === 'en' ? `/en${path === '/' ? '' : path}` : path)

export function splitLang(pathname: string): { lang: Lang; path: string } {
  const isEnglish = /^\/en(\/|$)/.test(pathname)
  return { lang: isEnglish ? 'en' : 'ru', path: isEnglish ? pathname.slice(3) || '/' : pathname }
}

export function useLang() {
  const lang = useContext(LangContext)
  const t = DICTS[lang]
  return { lang, t, href: (path: string) => pathIn(lang, path) }
}

export function useDate() {
  const { t } = useLang()
  return (iso: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
    // День переезда — дата без времени, часовой пояс её не сдвигает
    new Date(iso).toLocaleDateString(t.locale, iso.length === 10 ? { ...options, timeZone: 'UTC' } : options).replace(' г.', '')
}

export function useTitle(name?: string) {
  const { t } = useLang()
  useEffect(() => {
    document.title = name ? `${name} — Boxwood Movers` : t.title
  }, [name, t])
}
