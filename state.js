import { computed, reactive, ref } from 'vue'
import { demo, day, validate } from './model'
import { notify } from './ui'
const key = 'lajur-v1'
let snapshot = localStorage.getItem(key)
export const db = reactive(snapshot ? JSON.parse(snapshot) : demo())
if (!snapshot) {
  try {
    const initial = JSON.stringify(db)
    localStorage.setItem(key, initial)
    snapshot = initial
  } catch {
    notify('Tidak bisa menyimpan data di browser ini.')
  }
}
export const company = computed(() => db.name),
  tick = ref(0)
export function save(fn) {
  const copy = JSON.parse(JSON.stringify(db))
  try {
    if (localStorage.getItem(key) !== snapshot)
      throw Error('Data di tab lain berubah. Muat ulang halaman.')
    fn(copy)
    validate(copy)
    const raw = JSON.stringify(copy)
    localStorage.setItem(key, raw)
    snapshot = raw
    Object.assign(db, copy)
    tick.value++
    return true
  } catch (e) {
    notify(e.message)
    return false
  }
}
export const person = (id) =>
  db.people.find((x) => x.id === id)?.name || 'Tanpa kontak'
export const low = computed(() => db.products.filter((p) => p.stock <= p.min))
export const late = computed(() =>
  db.orders.filter((o) => !o.buy && o.total > o.paid && o.due < day()),
)
export const tasks = computed(() =>
  [
    ...late.value.map((o) => ({
      id: o.id,
      title: 'Faktur melewati jatuh tempo',
      info: person(o.party) + ' · ' + o.id,
      target: 3,
      urgent: true,
    })),
    ...low.value.map((p) => ({
      id: p.id,
      title: 'Stok menipis',
      info: p.name + ' · Sisa ' + p.stock + ' pcs',
      target: 4,
      urgent: true,
    })),
    ...db.orders
      .filter((o) => !o.done)
      .map((o) => ({
        id: 'work' + o.id,
        key: o.id,
        title: o.buy ? 'Penerimaan barang' : 'Pesanan perlu diproses',
        info: person(o.party) + ' · ' + o.id,
        target: o.buy ? 6 : 5,
      })),
    ...db.bank
      .filter((b) => !b.match)
      .map((b) => ({
        id: b.id,
        title: 'Pembayaran belum cocok',
        info: b.account + ' · ' + b.title,
        target: 12,
      })),
  ].map((t) => ({ ...t, ...db.tasks[t.id] })),
)
export const count = computed(
  () => tasks.value.filter((t) => !t.until || t.until <= day()).length,
)
