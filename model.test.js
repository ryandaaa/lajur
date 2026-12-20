import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  demo,
  order,
  fulfill,
  pay,
  reconcile,
  day,
  validate,
  empty,
} from './model.js'
test('partial payment, overpayment and exact bank match', () => {
  const d = demo()
  assert.throws(() => pay(d, 'INV-1048', 2400001, 'BCA'))
  pay(d, 'INV-1048', 2400000, 'BCA')
  assert.equal(d.orders[0].paid, 3450000)
  assert.throws(() => reconcile(d, d.bank[0].id, d.entries[0].id))
  reconcile(d, d.bank[0].id, d.entries[1].id)
  assert.throws(() => reconcile(d, d.bank[0].id, d.entries[1].id))
})
test('aggregate duplicate lines before delivery; receive only once', () => {
  const d = demo(),
    line = { product: 'p0', price: 5000, qty: 8 }
  const id = order(d, false, 'c0', [line, line], day())
  assert.throws(() => fulfill(d, id))
  const po = order(d, true, 'c6', [line], day())
  fulfill(d, po)
  assert.throws(() => fulfill(d, po))
  fulfill(d, id)
  assert.equal(d.products[0].stock, 4)
})
test('reject malformed restores and broken links', () => {
  assert.ok(validate(empty('Usaha')))
  const d = demo()
  assert.ok(validate(JSON.parse(JSON.stringify(d))))
  d.products.pop()
  d.orders[0].items[0].product = 'missing'
  assert.throws(() => validate(d))
  assert.throws(() => validate({ ...demo(), accounts: [] }))
  assert.throws(() => validate({ ...demo(), events: [{}] }))
})
