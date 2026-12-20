import { ref } from 'vue';
import { shift } from './model';
import { save, db } from './state';
import { notify, go, toast } from './ui';
export const modal = ref(null);
export function form(
  title,
  fields,
  submit,
  action = 'Simpan',
  lines = null,
  buy = false,
) {
  modal.value = {
    title,
    fields,
    submit,
    action,
    lines,
    buy,
    values: Object.fromEntries(
      Object.entries(fields).map(([k, [, type, value]]) => [
        k,
        value ?? (Array.isArray(type) ? type[0]?.[0] : ''),
      ]),
    ),
  };
}
export async function commit() {
  const m = modal.value;
  const missing = Object.entries(m.fields).find(
    ([k, [, type]]) =>
      typeof type === 'string' &&
      type !== 'optional' &&
      !String(m.values[k] ?? '').trim(),
  );
  if (missing) {
    m.error = 'Lengkapi kolom ' + missing[1][0].toLowerCase() + '.';
    return;
  }
  m.error = '';
  if (await save({ ...m.submit, v: m.values, lines: m.lines })) {
    modal.value = null;
    notify('Perubahan disimpan');
  } else m.error = toast.value;
}
export function contact(buy, p) {
  const label = buy ? 'pemasok' : 'pelanggan';
  form(
    (p ? 'Edit ' : 'Tambah ') + label,
    {
      name: ['Nama', 'text', p?.name],
      city: ['Kota', 'text', p?.city],
      contact: ['Kontak', 'optional', p?.contact],
      ...(buy ? { lead: ['Waktu pasok (hari)', 'number', p?.lead ?? 2] } : {}),
    },
    { op: 'contact', buy, id: p?.id },
  );
}
export function product(p) {
  form(
    p ? 'Edit produk' : 'Tambah produk',
    {
      name: ['Nama produk', 'text', p?.name],
      stock: ['Stok tersedia', 'number', p?.stock ?? 0],
      min: ['Batas minimum', 'number', p?.min ?? 5],
      cost: ['Harga pokok (Rp)', 'number', p?.cost],
      price: ['Harga jual (Rp)', 'number', p?.price],
      vendor: [
        'Pemasok',
        [
          ['', 'Belum dipilih'],
          ...db.people.filter((x) => x.buy).map((x) => [x.id, x.name]),
        ],
        p?.vendor,
      ],
    },
    { op: 'product', id: p?.id },
  );
}
export function newOrder(buy, p = null, party = null) {
  const people = db.people.filter((x) => x.buy === buy);
  if (!people.length) {
    go(buy ? 9 : 8);
    contact(buy);
    return;
  }
  if (!db.products.length) {
    go(7);
    product();
    return;
  }
  const item = p || db.products[0];
  form(
    buy ? 'Pesanan pembelian' : 'Pesanan penjualan',
    {
      party: [
        buy ? 'Pemasok' : 'Pelanggan',
        people.map((x) => [x.id, x.name]),
        party || (buy && item.vendor ? item.vendor : people[0].id),
      ],
      due: [buy ? 'Rencana penerimaan' : 'Jatuh tempo', 'date', shift(7)],
    },
    { op: 'order', buy },
    'Buat pesanan',
    [
      {
        product: item.id,
        qty: p ? Math.max(1, p.min * 2 - p.stock) : 1,
        price: buy ? item.cost : item.price,
      },
    ],
    buy,
  );
}
export function payment(o) {
  form(
    o.buy ? 'Bayar pemasok' : 'Catat pembayaran',
    {
      account: ['Akun', db.accounts.map((s) => [s, s])],
      sum: ['Nominal (Rp)', 'number', o.total - o.paid],
    },
    { op: 'payment', id: o.id },
  );
}
export async function deliver(o) {
  if (await save({ op: 'deliver', id: o.id })) notify('Stok diperbarui');
}
export function cash(account, transfer = false) {
  const list = db.accounts.filter((x) => x !== account);
  form(
    transfer ? 'Transfer dari ' + account : 'Transaksi ' + account,
    {
      type: transfer
        ? ['Tujuan', list.map((x) => [x, x])]
        : [
            'Kategori',
            ['Beban', 'Penjualan', 'Modal', 'Penarikan', 'Pembelian'].map(
              (x) => [x, x],
            ),
          ],
      title: ['Keterangan', 'text'],
      sum: ['Nominal (Rp)', 'number'],
    },
    { op: transfer ? 'transfer' : 'cash', account },
  );
}
