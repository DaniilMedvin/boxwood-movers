import { lazy, Suspense, useEffect } from 'react'
import { Outlet, Route, Routes, useLocation } from 'react-router'
import { Footer } from './components/Footer.tsx'
import { Header } from './components/Header.tsx'
import { splitLang, useLang } from './i18n/lang.ts'
import { LangProvider } from './i18n/links.tsx'
import { CalculatorPage } from './pages/CalculatorPage.tsx'
import { ContactsPage } from './pages/ContactsPage.tsx'
import { FaqPage } from './pages/FaqPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { NotFoundPage } from './pages/NotFoundPage.tsx'
import { ServicesPage } from './pages/ServicesPage.tsx'
import { TariffsPage } from './pages/TariffsPage.tsx'
import { TrackPage } from './pages/TrackPage.tsx'

// Админку гости не скачивают
const AdminApp = lazy(() => import('./admin/AdminApp.tsx'))

export function App() {
  const { lang, path } = splitLang(useLocation().pathname)

  // Смена языка оставляет на том же месте страницы
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  // «en?» — одно дерево на оба языка: при переключении введённое в форму не пропадает
  return (
    <LangProvider lang={lang}>
      <Routes>
        <Route path="/en?/admin/*" element={<Suspense><AdminApp /></Suspense>} />
        <Route path="/en?" element={<Site />}>
          <Route index element={<HomePage />} />
          <Route path="calculator" element={<CalculatorPage />} />
          <Route path="services" element={<ServicesPage />} />
          <Route path="tariffs" element={<TariffsPage />} />
          <Route path="faq" element={<FaqPage />} />
          <Route path="contacts" element={<ContactsPage />} />
          <Route path="track/:code?" element={<TrackPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </LangProvider>
  )
}

function Site() {
  const { t } = useLang()
  return (
    <div className="sheet">
      <a className="skip" href="#main">{t.skip}</a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
