import assert from 'node:assert/strict'
import { test } from 'node:test'
import file from '../../../seed/price-cases.json' with { type: 'json' }
import { calculate } from './price.ts'
import type { Move } from './types.ts'

for (const { name, move, lines, total } of file.cases) {
  test(name, () => {
    const price = calculate(move as Move, file.rates)
    assert.deepEqual(price.lines.map((line) => line.amount), lines)
    assert.equal(price.total, total)
  })
}
