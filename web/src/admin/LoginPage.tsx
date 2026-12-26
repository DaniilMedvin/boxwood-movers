import { useState } from 'react'
import { api, isDemo } from '../api/index.ts'
import { ApiError } from '../api/types.ts'
import { Field } from '../components/Field.tsx'
import { Logo } from '../components/Logo.tsx'
import { Notice } from '../components/Notice.tsx'
import { useLang } from '../i18n/lang.ts'
import { A, LangSwitch } from '../i18n/links.tsx'

export function LoginPage({ onDone }: { onDone: () => void }) {
  const { t } = useLang()
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<ApiError>()

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(undefined)
    try {
      await api.login(login, password)
      onDone()
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(500, 'unknown'))
    }
  }

  return (
    <main className="login">
      <form onSubmit={submit}>
        <div className="login-head">
          <A to="/" aria-label={t.admin.site}><Logo /></A>
          <LangSwitch />
        </div>
        <h1>{t.admin.loginTitle}</h1>
        {isDemo ? (
          <p>{t.admin.loginDemo}</p>
        ) : (
          <>
            <Field label={t.admin.login} name="login">
              {(control) => <input {...control} autoComplete="username" required value={login} onChange={(e) => setLogin(e.target.value)} />}
            </Field>
            <Field label={t.admin.password} name="password">
              {(control) => <input {...control} type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />}
            </Field>
          </>
        )}
        {error && <Notice error={error} />}
        <button className="button" type="submit">{isDemo ? t.admin.signInDemo : t.admin.signIn}</button>
      </form>
    </main>
  )
}
