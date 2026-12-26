import type { Move } from '../api/types.ts'

// Переезды для примеров на главной и для сравнения тарифов в админке
export const EXAMPLES: Move[] = [
  { kind: 'flat', rooms: 1, fromFloor: 2, fromLift: 'none', toFloor: 6, toLift: 'passenger', km: 8, packing: 'none' },
  { kind: 'flat', rooms: 2, fromFloor: 5, fromLift: 'none', toFloor: 9, toLift: 'cargo', km: 14, packing: 'materials' },
  { kind: 'flat', rooms: 3, fromFloor: 5, fromLift: 'none', toFloor: 2, toLift: 'passenger', km: 40, packing: 'full' },
  { kind: 'office', rooms: 4, fromFloor: 3, fromLift: 'passenger', toFloor: 7, toLift: 'cargo', km: 20, packing: 'materials' },
]
