import { computed, reactive, ref } from 'vue';
import { empty, day } from './model';
import { notify } from './ui';
export const db = reactive(empty('')),
  session = ref(null),
  company = computed(() => db.name),
  busy = ref(false),
  tick = ref(0);
const API = import.meta.env.VITE_API_BASE || '';
export async function api(path, data) {
  const r = await fetch(API + '/api/' + path, {
    credentials: 'include',
    ...(data
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }
      : {}),
  });
  if (r.status === 401 && session.value) location.reload();
  if (!r.headers.get('content-type')?.includes('application/json'))
    throw Error('Server Lajur belum terhubung.');
  const result = await r.json();
  if (!r.ok) throw Error(result.error);
  return result;
}
export async function load() {
  const { data, ...user } = await api('session');
  Object.assign(db, data);
  session.value = user;
}
export async function save(cmd) {
  if (busy.value) {
    notify('Sedang menyimpan');
    return false;
  }
  busy.value = true;
  try {
    const { data, rev } = await api('command', {
      ...cmd,
      business: session.value.business,
      rev: session.value.rev,
    });
    Object.assign(db, data);
    session.value.rev = rev;
    tick.value++;
    return true;
  } catch (e) {
    notify(e.message);
    return false;
  } finally {
    busy.value = false;
  }
}
export const person = (id) =>
  db.people.find((x) => x.id === id)?.name || 'Tanpa kontak';
export const low = computed(() => db.products.filter((p) => p.stock <= p.min));
export const late = computed(() =>
  db.orders.filter((o) => !o.buy && o.total > o.paid && o.due < day()),
);
export const tasks = computed(() =>
  [
    ...late.value.map((o) => ({
      id: o.id,
      title: 'Faktur melewati jatuh tempo',
      info: person(o.party) + ', ' + o.id,
      target: 3,
      urgent: true,
    })),
    ...low.value.map((p) => ({
      id: p.id,
      title: 'Stok menipis',
      info: p.name + ', sisa ' + p.stock + ' pcs',
      target: 4,
      urgent: true,
    })),
    ...db.orders
      .filter((o) => !o.done)
      .map((o) => ({
        id: 'work' + o.id,
        key: o.id,
        title: o.buy ? 'Penerimaan barang' : 'Pesanan perlu diproses',
        info: person(o.party) + ', ' + o.id,
        target: o.buy ? 6 : 5,
      })),
    ...db.bank
      .filter((b) => !b.match)
      .map((b) => ({
        id: b.id,
        title: 'Pembayaran belum cocok',
        info: b.account + ', ' + b.title,
        target: 12,
      })),
  ].map((t) => ({
    ...t,
    until: db.tasks[t.id]?.until,
    mine: db.tasks[t.id]?.assigned === session.value?.email,
  })),
);
export const count = computed(
  () => tasks.value.filter((t) => !t.until || t.until <= day()).length,
);
