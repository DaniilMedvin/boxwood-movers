import type { RequestStatus } from './types.ts'

// Как RequestRules.cs на сервере
export const NEXT: Record<RequestStatus, RequestStatus[]> = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['onTheWay', 'cancelled'],
  onTheWay: ['done'],
  done: [],
  cancelled: [],
}

export function normalizeCode(code: string) {
  const clean = code.toUpperCase().replace(/[^A-Z0-9]/g, '')
  return clean.length === 8 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : clean
}
