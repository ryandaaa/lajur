import { ref } from 'vue'
import { day, shift, uid, log, post, order, pay, fulfill, rp } from './model'
import { save, db } from './state'
import { notify, go, toast } from './ui'
export const modal = ref(null)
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
  }
}
export function commit() {
  const m = modal.value
  if (save((d) => m.submit(d, m.values, m.lines))) {
    modal.value = null
    notify('Perubahan disimpan')
  } else m.error = toast.value
}
export function contact(buy, p) {
  const label = buy ? 'pemasok' : 'pelanggan'
  form(
    (p ? 'Edit ' : 'Tambah ') + label,
    {
      name: ['Nama', 'text', p?.name],
      city: ['Kota', 'text', p?.city],
      contact: ['Kontak', 'optional', p?.contact],
      ...(buy ? { lead: ['Waktu pasok (hari)', 'number', p?.lead ?? 2] } : {}),
    },
    (d, v) => {
      const record = { ...v, buy, id: p?.id || uid() }
      if (p)
        Object.assign(
          d.people.find((x) => x.id === p.id),
          record,
        )
      else d.people.unshift(record)
      log(d, 'Data ' + label, record.name)
    },
  )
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
    (d, v) => {
      const record = { ...v, id: p?.id || uid() }
      if (p)
        Object.assign(
          d.products.find((x) => x.id === p.id),
          record,
        )
      else d.products.unshift(record)
      log(d, 'Data produk', v.name, {
        product: record.id,
        before: p?.stock ?? 0,
        after: v.stock,
      })
    },
  )
}
export function newOrder(buy, p = null, party = null) {
  const people = db.people.filter((x) => x.buy === buy)
  if (!people.length) {
    go(buy ? 9 : 8)
    contact(buy)
    return
  }
  if (!db.products.length) {
    go(7)
    product()
    return
  }
  const item = p || db.products[0]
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
    (d, v, lines) => order(d, buy, v.party, lines, v.due),
    'Buat pesanan',
    [
      {
        product: item.id,
        qty: p ? Math.max(1, p.min * 2 - p.stock) : 1,
        price: buy ? item.cost : item.price,
      },
    ],
    buy,
  )
}
export function payment(o) {
  form(
    o.buy ? 'Bayar pemasok' : 'Catat pembayaran',
    {
      account: ['Akun', db.accounts.map((s) => [s, s])],
      sum: ['Nominal (Rp)', 'number', o.total - o.paid],
    },
    (d, v) => pay(d, o.id, v.sum, v.account),
  )
}
export function deliver(o) {
  if (
    confirm(
      (o.buy ? 'Terima barang dan tambah' : 'Kirim pesanan dan kurangi') +
        ' stok untuk ' +
        o.id +
        '?',
    ) &&
    save((d) => fulfill(d, o.id))
  )
    notify('Stok diperbarui')
}
export function cash(account, transfer = false) {
  const list = db.accounts.filter((x) => x !== account)
  form(
    transfer ? 'Transfer dari ' + account : 'Transaksi · ' + account,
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
    (d, v) => {
      if (transfer) post(d, v.type, v.sum, v.title, 'Transfer')
      post(
        d,
        account,
        !transfer && ['Penjualan', 'Modal'].includes(v.type) ? v.sum : -v.sum,
        v.title,
        transfer ? 'Transfer' : v.type,
      )
      log(d, transfer ? 'Transfer' : v.type, v.title, { value: v.sum })
    },
  )
}
