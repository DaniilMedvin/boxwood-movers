import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeCode } from '../api/requestRules.ts'
import { checkContact } from './checkContact.ts'
import { DEFAULT_MOVE, isoDate, parseMove, toQuery } from './move.ts'

test('расчёт переживает дорогу в адрес и обратно', () => {
  const move = { kind: 'office', rooms: 4, fromFloor: 7, fromLift: 'cargo', toFloor: 1, toLift: 'none', km: 120, packing: 'full' } as const
  assert.deepEqual(parseMove(new URLSearchParams(toQuery(move))), move)
})

test('чужие значения в адресе не ломают калькулятор', () => {
  const move = parseMove(new URLSearchParams('kind=castle&rooms=99&from=-3-rope&to=abc&km=1e9&packing='))
  assert.deepEqual(move, { ...DEFAULT_MOVE, rooms: 5, km: 1000 })
})

test('номер заявки принимается как его набрали', () => {
  for (const typed of ['k7md-42xr', ' K7MD 42XR ', 'k7md42xr']) assert.equal(normalizeCode(typed), 'K7MD-42XR')
})

test('контакты: ошибочные поля названы', () => {
  const good = { name: 'Аня', phone: '+380 00 000 00 00', date: isoDate(1), comment: '', consent: true }
  assert.deepEqual(checkContact(good), [])
  assert.deepEqual(checkContact({ name: ' ', phone: '12', date: isoDate(0), comment: 'я'.repeat(1001), consent: false }), ['name', 'phone', 'date', 'comment', 'consent'])
})
