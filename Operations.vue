<script setup>
import { computed, ref, watch } from 'vue';
import { db, person, save } from './state';
import { go, page, names, focusId, notify } from './ui';
import { rp, fmt, day, log } from './model';
import { newOrder, product, contact, deliver, payment } from './actions';
import { Plus, X, ChevronRight } from 'lucide-vue-next';
const n = page.value,
  stock = [4, 7].includes(n),
  contacts = n >= 8,
  buy = [6, 9].includes(n);
const q = ref(''),
  filter = ref(n === 4 ? 1 : 0),
  id = ref(focusId.value);
const board = ref(n === 5);
const stage = (o) => (o.done ? 3 : o.stage || 0);
function advance(o) {
  save((d) => {
    const item = d.orders.find((x) => x.id === o.id);
    item.stage = stage(item) + 1;
    log(d, item.stage === 1 ? 'Diproses' : 'Siap kirim', item.id, {
      order: item.id,
    });
  });
}
const options = stock
  ? ['Semua produk', 'Stok kritis']
  : contacts
    ? ['Semua', 'Belum lunas']
    : ['Semua', 'Belum diproses', 'Belum lunas', 'Selesai'];
const orders = (p) => db.orders.filter((o) => o.party === p);
const balance = (p) => orders(p).reduce((s, o) => s + o.total - o.paid, 0);
const list = computed(() =>
  (stock ? db.products : contacts ? db.people : db.orders).filter((x) => {
    if (!stock && x.buy !== buy) return false;
    if (
      ![x.id, x.name, x.city, person(x.party), person(x.vendor)]
        .join(' ')
        .toLowerCase()
        .includes(q.value.toLowerCase())
    )
      return false;
    return (
      !filter.value ||
      (stock
        ? x.stock <= x.min
        : contacts
          ? balance(x.id) > 0
          : [true, !x.done, x.paid < x.total, x.done && x.paid === x.total][
              filter.value
            ])
    );
  }),
);
const current = computed(
  () => list.value.find((x) => x.id === id.value) || list.value[0],
);
const show = ref(!!focusId.value && !!list.value.length);
watch(current, (x) => {
  if (!x) show.value = false;
});
function select(key) {
  id.value = key;
  show.value = true;
}
function add() {
  if (stock) product();
  else if (contacts) contact(buy);
  else newOrder(buy);
}
watch(
  () => db.orders.length,
  () => {
    if (!contacts && !stock) {
      q.value = '';
      filter.value = 0;
      select(db.orders[0].id);
    }
  },
);
function adjust(p, e) {
  const v = e.target.valueAsNumber;
  if (
    !Number.isSafeInteger(v) ||
    v < 0 ||
    v > 1e9 ||
    v === p.stock ||
    !save((d) => {
      d.products.find((x) => x.id === p.id).stock = v;
      log(d, 'Penyesuaian stok', p.name, {
        product: p.id,
        before: p.stock,
        after: v,
      });
    })
  )
    e.target.value = p.stock;
  else notify('Stok diperbarui');
}
const related = computed(() =>
  db.orders.filter(
    (o) => !o.done && o.items.some((i) => i.product === current.value?.id),
  ),
);
</script>
<template>
  <div class="split" :class="{ show }">
    <section class="pad">
      <div class="bar">
        <h1>{{ names[n] }}</h1>
        <button class="primary" @click="add">
          <Plus />{{
            stock
              ? 'Produk'
              : contacts
                ? buy
                  ? 'Pemasok'
                  : 'Pelanggan'
                : 'Pesanan'
          }}
        </button>
      </div>
      <div class="row">
        <input v-model="q" placeholder="Cari…" aria-label="Cari" /><select
          style="width: auto"
          v-model="filter"
          aria-label="Filter"
        >
          <option v-for="(o, i) in options" :value="i">{{ o }}</option>
        </select>
      </div>
      <div v-if="n === 5" class="switch">
        <button :class="{ under: board }" @click="board = true">Papan</button
        ><button :class="{ under: !board }" @click="board = false">
          Daftar
        </button>
      </div>
      <div v-if="board" class="board">
        <div v-for="(name, k) in ['Baru', 'Diproses', 'Siap kirim', 'Dikirim']">
          <div class="row">
            <b>{{ name }}</b><small>{{
              list.filter((o) => stage(o) === k).length
            }}</small>
          </div>
          <button
            v-for="o in list.filter((o) => stage(o) === k)"
            :class="{ sel: current === o }"
            @click="select(o.id)"
          >
            <small>{{ o.id }}</small><b>{{ person(o.party) }}</b
            ><span>{{ rp(o.total) }}</span> <small>{{ fmt(o.due) }}</small>
          </button>
        </div>
      </div>
      <div class="scroll" v-else>
        <table>
          <thead>
            <tr>
              <th>{{ stock ? 'Produk' : contacts ? 'Nama' : 'Nomor' }}</th>
              <th>
                {{
                  stock
                    ? 'Stok'
                    : contacts
                      ? 'Kota'
                      : buy
                        ? 'Pemasok'
                        : 'Pelanggan'
                }}
              </th>
              <th>{{ stock ? 'Minimum' : contacts ? 'Pesanan' : 'Status' }}</th>
              <th>{{ stock ? 'Pemasok' : 'Belum lunas' }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="x in list"
              :key="x.id"
              :class="{ sel: x === current }"
              @click="select(x.id)"
              tabindex="0"
              @keydown.enter.self="select(x.id)"
            >
              <template v-if="stock"
                ><td>{{ x.name }}</td>
                <td>
                  <input
                    class="cell"
                    aria-label="Stok"
                    type="number"
                    min="0"
                    :value="x.stock"
                    :class="{ warning: x.stock <= x.min }"
                    @click.stop
                    @keydown.enter="$event.target.blur()"
                    @change="adjust(x, $event)"
                  />
                </td>
                <td>{{ x.min }}</td>
                <td>{{ person(x.vendor) }}</td></template
              >
              <template v-else-if="contacts"
                ><td>{{ x.name }}</td>
                <td>{{ x.city }}</td>
                <td>{{ orders(x.id).length }}</td>
                <td>{{ rp(balance(x.id)) }}</td></template
              >
              <template v-else
                ><td>{{ x.id }}</td>
                <td>{{ person(x.party) }}</td>
                <td>
                  {{ x.done ? (buy ? 'Diterima' : 'Dikirim') : 'Terbuka' }}
                </td>
                <td>{{ rp(x.total - x.paid) }}</td></template
              >
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="!list.length" class="empty">Tidak ada data yang cocok.</p>
      <template v-if="stock && current"
        ><h2 class="line">Dampak persediaan</h2>
        <div class="flow">
          <button
            class="btn"
            :disabled="!current.vendor"
            @click="go(9, current.vendor)"
          >
            {{ person(current.vendor) }}</button><ChevronRight /><b>{{
            current.name
          }}</b
          ><ChevronRight />
          <div>
            <button v-for="o in related" @click="go(o.buy ? 6 : 5, o.id)">
              {{ o.id }}</button><small v-if="!related.length"
              >Tidak ada pesanan terbuka</small
            >
          </div>
        </div></template
      >
    </section>
    <section class="pad stack" v-if="current">
      <div class="row">
        <h2>{{ current.name || current.id }}</h2>
        <button aria-label="Kembali" @click="show = false" class="back">
          <X />
        </button>
      </div>
      <template v-if="stock">
        <div class="big">{{ current.stock }} pcs</div>
        <div class="row">
          Pemasok <b>{{ person(current.vendor) }}</b>
        </div>
        <p :class="{ warning: current.stock <= current.min }">
          Minimum {{ current.min }} pcs
        </p>
        <div class="row">
          Harga jual<b>{{ rp(current.price) }}</b>
        </div>
        <div class="row">
          Harga pokok<b>{{ rp(current.cost) }}</b>
        </div>
        <div class="bar">
          <button class="primary" @click="newOrder(true, current)">
            Pesan ulang</button
          ><button class="btn" @click="product(current)">Edit produk</button>
        </div>
        <h3 class="line">Agenda pasokan</h3>
        <p v-if="!related.some((o) => o.buy)" class="muted">
          Belum ada penerimaan terjadwal.
        </p>
        <button
          class="row sel"
          v-for="o in related.filter((o) => o.buy)"
          @click="go(6, o.id)"
        >
          {{ fmt(o.due) }} <b>{{ o.id }}</b>
        </button>
        <h3 class="line">Mutasi stok</h3>
        <div
          v-for="e in db.events.filter((e) => e.product === current.id)"
          class="row"
        >
          <small>{{ fmt(e.date) }}</small>{{ e.before }} → {{ e.after }}
        </div>
      </template>
      <template v-else-if="contacts">
        <p>
          {{ current.city }} · {{ current.contact || 'Kontak belum diisi' }}
        </p>
        <p v-if="buy">Waktu pasok {{ current.lead }} hari</p>
        <div>
          <small>{{ buy ? 'Utang' : 'Piutang' }}</small>
          <div class="big">{{ rp(balance(current.id)) }}</div>
        </div>
        <div class="bar">
          <button class="primary" @click="newOrder(buy, null, current.id)">
            Buat pesanan</button
          ><button class="btn" @click="contact(buy, current)">
            Edit kontak
          </button>
        </div>
        <h3>Riwayat pesanan</h3>
        <button
          class="row line"
          v-for="o in orders(current.id)"
          @click="go(buy ? 6 : 5, o.id)"
        >
          {{ o.id }}<b>{{ rp(o.total) }}</b>
        </button>
        <p v-if="!orders(current.id).length">Belum ada pesanan.</p>
        <template v-if="buy"
          ><h3>Daftar harga</h3>
          <button
            class="row"
            v-for="p in db.products.filter((x) => x.vendor === current.id)"
            @click="go(7, p.id)"
          >
            {{ p.name }} <b>{{ rp(p.cost) }}</b>
          </button></template
        >
      </template>
      <template v-else>
        <button class="sel" @click="go(buy ? 9 : 8, current.party)">
          {{ person(current.party) }}<ChevronRight />
        </button>
        <p>
          {{ buy ? 'Rencana penerimaan' : 'Jatuh tempo' }} ·
          {{ fmt(current.due) }}
        </p>
        <div class="row line" v-for="l in current.items">
          <div>
            {{ l.name }}<br /><small>{{ l.qty }} × {{ rp(l.price) }}</small>
          </div>
          {{ rp(l.qty * l.price) }}
        </div>
        <div class="row line">
          Total<b>{{ rp(current.total) }}</b>
        </div>
        <div class="row">
          Dibayar<b>{{ rp(current.paid) }}</b>
        </div>
        <div class="row">
          Sisa<b>{{ rp(current.total - current.paid) }}</b>
        </div>
        <div class="bar">
          <button
            v-if="!buy && stage(current) < 2"
            class="btn"
            @click="advance(current)"
          >
            {{
              stage(current) === 0 ? 'Mulai proses' : 'Tandai siap kirim'
            }}</button><button
            v-if="!current.done"
            class="primary"
            @click="deliver(current)"
          >
            {{ buy ? 'Terima barang' : 'Kirim pesanan' }}
          </button>
          <button
            class="btn"
            v-if="current.paid < current.total"
            @click="payment(current)"
          >
            Catat pembayaran
          </button>
        </div>
        <h3>Riwayat</h3>
        <div
          class="row"
          v-for="e in db.events.filter((x) => x.order === current.id)"
        >
          {{ e.title }}<small>{{ fmt(e.date) }}</small>
        </div>
      </template>
    </section>
  </div>
</template>
