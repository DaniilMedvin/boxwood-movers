export type MoveKind = 'flat' | 'office'
export type Lift = 'none' | 'passenger' | 'cargo'
export type Packing = 'none' | 'materials' | 'full'
export type RequestStatus = 'new' | 'confirmed' | 'onTheWay' | 'done' | 'cancelled'

export type Move = {
  kind: MoveKind
  rooms: number
  fromFloor: number
  fromLift: Lift
  toFloor: number
  toLift: Lift
  km: number
  packing: Packing
}

export type Rates = {
  flatBase: number
  flatRoom: number
  officeBase: number
  officeRoom: number
  carryPerFloor: number
  passengerLift: number
  kmIncluded: number
  perKm: number
  materials: number
  fullPacking: number
}

export type LineCode = 'work' | 'from' | 'to' | 'distance' | 'packing'
export type Price = { lines: { code: LineCode; amount: number }[]; total: number }
export type Tariff = { id: number; rates: Rates; createdAt: string }
export type StatusChange = { status: RequestStatus; at: string }

export type RequestInput = {
  move: Move
  expectedTotal: number
  name: string
  phone: string
  date: string
  comment: string
  consent: boolean
}

export type PublicRequest = {
  code: string
  status: RequestStatus
  history: StatusChange[]
  date: string
  move: Move
  price: Price
}

export type MoveRequest = PublicRequest & {
  id: number
  name: string
  phone: string
  comment: string
  tariffId: number
  note: string
  createdAt: string
}

// Код ошибки, текст на нужном языке лежит в i18n
export type ErrorCode =
  | 'offline' | 'unknown' | 'signIn' | 'notFound' | 'tooMany' | 'checkFields'
  | 'priceChanged' | 'wrongStatus' | 'changedByOther' | 'wrongLogin' | 'storageFull'

export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode
  readonly fields: string[]

  constructor(status: number, code: ErrorCode, fields: string[] = []) {
    super(code)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export interface Api {
  tariff(): Promise<Tariff>
  quote(move: Move): Promise<Price>
  create(input: RequestInput): Promise<{ code: string; total: number }>
  track(code: string): Promise<PublicRequest>
  me(): Promise<{ login: string }>
  login(login: string, password: string): Promise<{ login: string }>
  logout(): Promise<void>
  requests(): Promise<MoveRequest[]>
  moveRequest(id: number, status: RequestStatus): Promise<void>
  saveNote(id: number, note: string): Promise<void>
  tariffs(): Promise<Tariff[]>
  saveTariff(rates: Rates): Promise<Tariff>
}
