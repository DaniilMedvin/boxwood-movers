import seedRequests from '../../../seed/requests.json'
import seedTariffs from '../../../seed/tariffs.json'
import { checkContact } from '../utils/checkContact.ts'
import { isoDate } from '../utils/move.ts'
import { calculate } from './price.ts'
import { NEXT, normalizeCode } from './requestRules.ts'
import { ApiError, type Api, type Move, type MoveRequest, type RequestStatus, type Tariff } from './types.ts'

type State = { tariffs: Tariff[]; requests: MoveRequest[]; signedIn: boolean }

const KEY = 'boxwood-demo-1'
const HOUR = 3_600_000
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

function seed(): State {
  const now = Date.now()
  const at = (time: number) => new Date(time).toISOString()
  const tariffs = seedTariffs.map(({ daysAgo, rates }, i) => ({ id: i + 1, rates, createdAt: at(now - daysAgo * 24 * HOUR) }))
  const requests = seedRequests.map(({ inDays, tariff, ...request }, i) => {
    const history = request.history.map((h) => ({ status: h.status as RequestStatus, at: at(now - h.hoursAgo * HOUR) }))
    const move = request.move as Move
    return {
      ...request,
      id: i + 1,
      move,
      date: isoDate(inDays),
      price: calculate(move, tariffs[tariff]!.rates),
      tariffId: tariffs[tariff]!.id,
      status: history.at(-1)!.status,
      history,
      createdAt: history[0]!.at,
    }
  })
  return { tariffs, requests, signedIn: false }
}

function read(): State {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved) as State
  } catch {
    // Хранилище закрыто настройками или повреждено: начинаем с исходных данных
  }
  return seed()
}

let state = read()

// Меняем копию: если правило не пустит, прежние данные останутся
function change<T>(work: (draft: State) => T): T {
  const draft = structuredClone(state)
  const result = work(draft)
  try {
    localStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    throw new ApiError(507, 'storageFull')
  }
  state = draft
  return result
}

const current = () => state.tariffs.at(-1)!

function newCode() {
  const letters = [...crypto.getRandomValues(new Uint8Array(8))].map((n) => ALPHABET[n % 32])
  return normalizeCode(letters.join(''))
}

function staff() {
  if (!state.signedIn) throw new ApiError(401, 'signIn')
}

function find(draft: State, id: number) {
  const request = draft.requests.find((r) => r.id === id)
  if (!request) throw new ApiError(404, 'notFound')
  return request
}

export const demoApi: Api = {
  async tariff() {
    return current()
  },
  async quote(move) {
    return calculate(move, current().rates)
  },
  async create({ move, expectedTotal, ...contact }) {
    const fields = checkContact(contact)
    if (fields.length) throw new ApiError(400, 'checkFields', fields)
    const price = calculate(move, current().rates)
    if (price.total !== expectedTotal) throw new ApiError(409, 'priceChanged')
    const now = new Date().toISOString()
    const code = newCode()
    change((draft) =>
      draft.requests.push({
        move, price, code,
        name: contact.name.trim(), phone: contact.phone.trim(), comment: contact.comment.trim(), date: contact.date,
        id: draft.requests.length + 1, tariffId: current().id, status: 'new', history: [{ status: 'new', at: now }], note: '', createdAt: now,
      }),
    )
    return { code, total: price.total }
  },
  async track(code) {
    const found = state.requests.find((r) => r.code === normalizeCode(code))
    if (!found) throw new ApiError(404, 'notFound')
    return found
  },
  async me() {
    staff()
    return { login: 'demo' }
  },
  async login() {
    change((draft) => void (draft.signedIn = true))
    return { login: 'demo' }
  },
  async logout() {
    change((draft) => void (draft.signedIn = false))
  },
  async requests() {
    staff()
    return state.requests.toReversed()
  },
  async moveRequest(id, status) {
    staff()
    change((draft) => {
      const request = find(draft, id)
      if (!NEXT[request.status].includes(status)) throw new ApiError(409, 'wrongStatus')
      request.status = status
      request.history.push({ status, at: new Date().toISOString() })
    })
  },
  async saveNote(id, note) {
    staff()
    change((draft) => void (find(draft, id).note = note.trim()))
  },
  async tariffs() {
    staff()
    return state.tariffs.toReversed()
  },
  async saveTariff(rates) {
    staff()
    return change((draft) => {
      const tariff = { id: draft.tariffs.length + 1, rates, createdAt: new Date().toISOString() }
      draft.tariffs.push(tariff)
      return tariff
    })
  },
}
