import type { Rates } from '../api/types.ts'

export const RATE_GROUPS = [
  ['work', ['flatBase', 'flatRoom', 'officeBase', 'officeRoom']],
  ['stairs', ['carryPerFloor', 'passengerLift']],
  ['road', ['kmIncluded', 'perKm']],
  ['packing', ['materials', 'fullPacking']],
] as const satisfies [string, (keyof Rates)[]][]
