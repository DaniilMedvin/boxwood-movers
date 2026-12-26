import { Route, Routes } from 'react-router'
import { api, isDemo } from '../api/index.ts'
import { Logo } from '../components/Logo.tsx'
import { Notice } from '../components/Notice.tsx'
import { useLang, useTitle } from '../i18n/lang.ts'
import { A, LangSwitch, NavA } from '../i18n/links.tsx'
import { NotFoundPage } from '../pages/NotFoundPage.tsx'
import { useLoad } from '../utils/useLoad.ts'
import '../styles/admin.css'
import { LoginPage } from './LoginPage.tsx'
import { RequestsPage } from './RequestsPage.tsx'
import { TariffsPage } from './TariffsPage.tsx'

export default function AdminApp() {
  const { t } = useLang()
  useTitle(t.admin.title)
  const { data: me, error, loading, reload } = useLoad('me', () => api.me())

  if (error?.status === 401) return <LoginPage onDone={reload} />
  if (error) return <div className="sheet admin"><Notice error={error} onRetry={reload} /></div>
  if (!me) return <div className="sheet admin" aria-busy={loading} />

  return (
    <div className="sheet admin">
      <header className="header">
        <A className="header-logo" to="/" aria-label={t.admin.site}><Logo /></A>
        <div className="utility">
          <A to="/">{t.admin.site}</A>
          <button type="button" onClick={() => api.logout().finally(reload)}>{t.admin.signOut}</button>
          <LangSwitch />
        </div>
        <nav className="nav" data-open aria-label={t.admin.nav}>
          <NavA to="/admin" end>{t.admin.requests}</NavA>
          <NavA to="/admin/tariffs">{t.admin.tariffs}</NavA>
        </nav>
      </header>
      {isDemo && <p className="admin-demo">{t.admin.demo}</p>}
      <main>
        <Routes>
          <Route index element={<RequestsPage onExpired={reload} />} />
          <Route path="tariffs" element={<TariffsPage onExpired={reload} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  )
}
