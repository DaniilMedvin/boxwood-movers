import type { Lift, Move, Price, Rates } from './types.ts'

// Повтор PriceCalculator.cs: для демо без сервера и примеров цен. Обе версии проверяет seed/price-cases.json
export function calculate(move: Move, rates: Rates): Price {
  const isFlat = move.kind === 'flat'
  const packing = { none: 0, materials: rates.materials, full: rates.fullPacking }[move.packing]
  const lines: Price['lines'] = [
    { code: 'work', amount: (isFlat ? rates.flatBase : rates.officeBase) + (isFlat ? rates.flatRoom : rates.officeRoom) * move.rooms },
    { code: 'from', amount: carry(move.fromFloor, move.fromLift, move.rooms, rates) },
    { code: 'to', amount: carry(move.toFloor, move.toLift, move.rooms, rates) },
    { code: 'distance', amount: Math.max(0, move.km - rates.kmIncluded) * rates.perKm },
    { code: 'packing', amount: move.rooms * packing },
  ]
  return { lines, total: lines.reduce((sum, line) => sum + line.amount, 0) }
}

function carry(floor: number, lift: Lift, rooms: number, rates: Rates) {
  if (floor <= 1 || lift === 'cargo') return 0
  return lift === 'none' ? rates.carryPerFloor * (floor - 1) * rooms : rates.passengerLift * rooms
}
