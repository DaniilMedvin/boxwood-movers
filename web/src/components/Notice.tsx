import type { ApiError } from '../api/types.ts'
import { useLang } from '../i18n/lang.ts'

export function Notice({ error, onRetry }: { error: ApiError; onRetry?: () => void }) {
  const { t } = useLang()
  return (
    <p className="notice" role="alert">
      {t.errors[error.code]}
      {onRetry && <button type="button" className="link" onClick={onRetry}>{t.retry}</button>}
    </p>
  )
}
