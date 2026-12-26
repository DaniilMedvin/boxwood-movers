import type { Lift, Move, MoveKind, Packing } from '../api/types.ts'

// Границы — как в MoveInput на сервере
export const LIMITS = { rooms: [1, 5], floor: [1, 30], km: [1, 1000] } as const

export const DEFAULT_MOVE: Move = {
  kind: 'flat', rooms: 2, fromFloor: 5, fromLift: 'none', toFloor: 3, toLift: 'passenger', km: 10, packing: 'none',
}

const KINDS: MoveKind[] = ['flat', 'office']
const LIFTS: Lift[] = ['none', 'passenger', 'cargo']
const PACKINGS: Packing[] = ['none', 'materials', 'full']

export function clamp(value: number, [min, max]: readonly [number, number]) {
  return Math.min(max, Math.max(min, Math.round(value)))
}

// Расчёт живёт в адресе: ссылку можно отправить, а смена языка его не сбросит
export function toQuery(move: Move) {
  return `?${new URLSearchParams({
    kind: move.kind, rooms: `${move.rooms}`, from: `${move.fromFloor}-${move.fromLift}`, to: `${move.toFloor}-${move.toLift}`,
    km: `${move.km}`, packing: move.packing,
  })}`
}

export function parseMove(query: URLSearchParams): Move {
  const one = <T extends string>(value: string | null | undefined, list: T[], fallback: T) => list.find((x) => x === value) ?? fallback
  const number = (value: string | null | undefined, limits: readonly [number, number], fallback: number) =>
    value && Number.isFinite(Number(value)) ? clamp(Number(value), limits) : fallback
  const [fromFloor, fromLift] = (query.get('from') ?? '').split('-')
  const [toFloor, toLift] = (query.get('to') ?? '').split('-')
  const d = DEFAULT_MOVE
  return {
    kind: one(query.get('kind'), KINDS, d.kind),
    rooms: number(query.get('rooms'), LIMITS.rooms, d.rooms),
    fromFloor: number(fromFloor, LIMITS.floor, d.fromFloor),
    fromLift: one(fromLift, LIFTS, d.fromLift),
    toFloor: number(toFloor, LIMITS.floor, d.toFloor),
    toLift: one(toLift, LIFTS, d.toLift),
    km: number(query.get('km'), LIMITS.km, d.km),
    packing: one(query.get('packing'), PACKINGS, d.packing),
  }
}

// Дата по UTC, как на сервере: сегодня плюс дни
export function isoDate(days: number) {
  const date = new Date()
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
