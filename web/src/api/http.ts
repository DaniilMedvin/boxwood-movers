import { ApiError, type Api, type ErrorCode } from './types.ts'

const BY_STATUS: Record<number, ErrorCode> = { 400: 'checkFields', 401: 'signIn', 404: 'notFound', 429: 'tooMany' }
const FROM_SERVER: ErrorCode[] = ['priceChanged', 'wrongStatus', 'changedByOther', 'wrongLogin']

async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'offline')
  }
  if (!response.ok) throw await toError(response)
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

async function toError(response: Response) {
  const problem = await response.json().catch(() => ({}))
  const fields = Object.keys(problem.errors ?? {}).map((name) => name.charAt(0).toLowerCase() + name.slice(1))
  const code = FROM_SERVER.find((known) => known === problem.detail) ?? BY_STATUS[response.status] ?? 'unknown'
  return new ApiError(response.status, code, fields)
}

export const httpApi: Api = {
  tariff: () => send('GET', '/tariff'),
  quote: (move) => send('POST', '/quote', move),
  create: (input) => send('POST', '/requests', input),
  track: (code) => send('GET', `/requests/${encodeURIComponent(code)}`),
  me: () => send('GET', '/auth/me'),
  login: (login, password) => send('POST', '/auth/login', { login, password }),
  logout: () => send('POST', '/auth/logout'),
  requests: () => send('GET', '/admin/requests'),
  moveRequest: (id, status) => send('PUT', `/admin/requests/${id}/status`, { status }),
  saveNote: (id, note) => send('PUT', `/admin/requests/${id}/note`, { note }),
  tariffs: () => send('GET', '/admin/tariffs'),
  saveTariff: (rates) => send('POST', '/admin/tariffs', rates),
}
