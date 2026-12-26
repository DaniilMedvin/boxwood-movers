import type { RequestInput } from '../api/types.ts'
import { isoDate } from './move.ts'

export type Contact = Omit<RequestInput, 'move' | 'expectedTotal'>

// Правила — как в CreateMoveRequest на сервере
export function checkContact(contact: Contact) {
  const bad: (keyof Contact)[] = []
  if (!contact.name.trim() || contact.name.length > 80) bad.push('name')
  if (!/^\+?[\d\s()-]{9,20}$/.test(contact.phone)) bad.push('phone')
  if (contact.date < isoDate(1) || contact.date > isoDate(365)) bad.push('date')
  if (contact.comment.length > 1000) bad.push('comment')
  if (!contact.consent) bad.push('consent')
  return bad
}
