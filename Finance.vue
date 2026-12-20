<script setup>
import { ref, computed, watch } from 'vue';
import { db, save } from './state';
import { focusId, page, names, notify, download } from './ui';
import { rp, day, fmt, uid, log, reconcile } from './model';
import { form, cash } from './actions';
import Forecast from './Forecast.vue';
import { Plus, Download, Printer, ArrowLeftRight } from 'lucide-vue-next';
const n = page.value,
  acct = ref(db.accounts[0]),
  month = ref(day().slice(0, 7)),
  index = ref(0),
  selected = ref(''),
  bank = ref(focusId.value),
  entry = ref(''),
  mode = ref(false),
  query = ref('');
const total = (arr) => arr.reduce((s, e) => s + e.value, 0);
const rows = computed(() => {
  let balance = 0;
  return db.entries
    .slice()
    .reverse()
    .filter((e) => n !== 11 || e.account === acct.value)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => ({ ...e, balance: (balance += e.value) }))
    .reverse()
    .filter(
      (e) =>
        (n === 11 || !month.value || e.date.startsWith(month.value)) &&
        e.title.toLowerCase().includes(query.value.toLowerCase()),
    );
});
const item = computed(
  () => rows.value.find((e) => e.id === selected.value) || rows.value[0],
);
const invoice = computed(() =>
  db.orders.find((o) => o.id === item.value?.order),
);
function addAccount() {
  form('Akun baru', { name: ['Nama akun', 'text'] }, (d, v) => {
    if (d.accounts.includes(v.name)) throw Error('Akun sudah ada');
    d.accounts.push(v.name);
    acct.value = v.name;
  });
}
function mutation() {
  form(
    'Catat mutasi bank',
    {
      account: ['Akun', db.accounts.map((a) => [a, a])],
      title: ['Deskripsi', 'text'],
      date: ['Tanggal', 'date', day()],
      direction: [
        'Arah',
        [
          ['in', 'Masuk'],
          ['out', 'Keluar'],
        ],
      ],
      sum: ['Nominal', 'number'],
    },
    (d, v) => {
      if (!v.sum) throw Error('Isi nominal');
      bank.value = uid();
      d.bank.unshift({
        id: bank.value,
        date: v.date,
        title: v.title,
        value: v.sum * (v.direction === 'in' ? 1 : -1),
        account: v.account,
        match: '',
      });
      log(d, 'Mutasi bank masuk', v.title);
      mode.value = false;
    },
  );
}
const bankRows = computed(() =>
  db.bank.filter((e) => !!e.match === mode.value),
);
const active = computed(
  () => bankRows.value.find((x) => x.id === bank.value) || bankRows.value[0],
);
const candidates = computed(() =>
  db.entries
    .filter(
      (e) =>
        active.value &&
        (mode.value
          ? e.id === active.value.match
          : e.account === active.value.account &&
            !db.bank.some((b) => b.match === e.id)),
    )
    .sort(
      (a, b) =>
        Number(b.value === active.value.value) -
        Number(a.value === active.value.value),
    ),
);
const picked = computed(() =>
  candidates.value.find((e) => e.id === entry.value),
);
watch(active, () => (entry.value = ''));
function match() {
  if (
    save((d) => {
      if (mode.value) {
        d.bank.find((x) => x.id === active.value.id).match = '';
        log(d, 'Pencocokan dibatalkan', active.value.title);
      } else reconcile(d, active.value.id, entry.value);
    })
  ) {
    notify('Rekonsiliasi diperbarui');
    entry.value = '';
  }
}
const reports = [
  'Arus kas',
  'Piutang terbuka',
  'Utang terbuka',
  'Nilai persediaan',
  'Laba kotor pesanan',
  'Laba rugi kas',
];
const title = computed(() => reports[index.value]);
const report = computed(() => {
  const ix = index.value;
  if (ix === 3) return db.products.map((p) => [p.name, p.stock * p.cost]);
  if (ix === 1 || ix === 2)
    return db.orders
      .filter((o) => o.buy === (ix === 2) && o.total > o.paid)
      .map((o) => [o.id + ' · ' + fmt(o.due), o.total - o.paid]);
  if (ix === 4)
    return db.orders
      .filter(
        (o) => !o.buy && o.done && (o.closed || o.date).startsWith(month.value),
      )
      .map((o) => [
        o.id,
        o.items.reduce((s, l) => s + (l.price - l.cost) * l.qty, 0),
      ]);
  const period = db.entries.filter(
    (e) => e.date.startsWith(month.value) && e.type !== 'Transfer',
  );
  if (ix === 5)
    return ['Penjualan', 'Pembelian', 'Beban'].map((k) => [
      k,
      total(period.filter((e) => e.type === k)),
    ]);
  return Array.from(new Set(period.map((e) => e.type)), (t) => [
    t,
    total(period.filter((e) => e.type === t)),
  ]);
});
const sum = computed(() => report.value.reduce((s, r) => s + r[1], 0));
function csv() {
  const quote = (s) =>
    typeof s === 'number'
      ? s
      : '"' +
        String(s)
          .replace(/^([\s=+@-])/, "'$1")
          .replaceAll('"', '""') +
        '"';
  download(
    '\ufeff' +
      [['Keterangan', 'Rupiah'], ...report.value, ['Total', sum.value]]
        .map((r) => r.map(quote).join(';'))
        .join('\r\n'),
    title.value + '.csv',
    'text/csv',
  );
}
function printPage() {
  window.print();
}
</script>
<template>
  <div class="pad finance">
    <div class="bar">
      <h1>{{ names[n] }}</h1>
      <div class="row wrap" v-if="n === 11">
        <button class="btn" @click="addAccount">Buat akun</button
        ><button class="btn" @click="cash(acct, true)">
          <ArrowLeftRight />Transfer</button
        ><button class="primary" @click="cash(acct)"><Plus />Transaksi</button>
      </div>
      <button class="primary" v-if="n === 12" @click="mutation">
        <Plus />Mutasi bank
      </button>
      <div class="row wrap" v-if="n === 13">
        <button class="btn" @click="printPage"><Printer />Cetak / PDF</button
        ><button class="primary" @click="csv"><Download />CSV</button>
      </div>
    </div>
    <template v-if="n < 12">
      <Forecast v-if="n === 10" />
      <template v-else
        ><div class="switch">
          <button
            v-for="a in db.accounts"
            :class="{ under: acct === a }"
            @click="
              acct = a;
              selected = '';
            "
          >
            {{ a }}
          </button>
        </div>
        <small>Saldo {{ acct }}</small>
        <p class="big">
          {{ rp(total(db.entries.filter((e) => e.account === acct))) }}
        </p></template
      >
      <div class="books">
        <section>
          <div class="row">
            <input placeholder="Cari transaksi…" v-model="query" /><input
              type="month"
              v-if="n === 10"
              style="width: 175px"
              v-model="month"
              aria-label="Bulan jurnal"
            />
          </div>
          <div class="row muted lineTitle">
            <small>Tanggal & waktu</small><small>Transaksi</small
            ><small>Saldo berjalan</small>
          </div>
          <template v-for="(e, i) in rows" :key="e.id">
            <div class="row date" v-if="e.date !== rows[i - 1]?.date">
              {{ fmt(e.date) }}<b>{{ rp(e.balance) }}</b>
            </div>
            <button
              class="stamp ledger"
              :class="{ sel: e === item }"
              @click="selected = e.id"
            >
              <small>{{ e.time }}</small>
              <div>
                {{ e.title }}<br /><small>{{ e.account }}</small>
              </div>
              <span :style="{ color: e.value > 0 ? 'var(--green)' : '' }">{{
                rp(e.value)
              }}</span><span>{{ rp(e.balance) }}</span>
            </button>
          </template>
          <p v-if="!rows.length" class="empty">Tidak ada transaksi.</p>
        </section>
        <section class="stack" v-if="item">
          <h2>Rincian transaksi</h2>
          <p>{{ item.title }} · {{ fmt(item.date) }}</p>
          <div class="big">{{ rp(item.value) }}</div>
          <small>{{ item.account }} · {{ item.type }}</small>
          <template v-if="invoice"
            ><div v-for="l in invoice.items">
              <div class="row">
                {{ l.name }} <b>{{ rp(l.qty * l.price) }}</b>
              </div>
              <div
                class="meter"
                :style="{
                  width: ((l.qty * l.price) / invoice.total) * 100 + '%',
                }"
              ></div>
            </div>
            <button class="btn" @click="$emit('open', invoice)">
              Buka pesanan
            </button></template
          >
          <p v-else>Saldo setelah transaksi<br />{{ rp(item.balance) }}</p>
        </section>
      </div></template
    >
    <template v-if="n === 12">
      <div class="switch">
        <button :class="{ under: !mode }" @click="mode = false">
          Belum cocok</button
        ><button :class="{ under: mode }" @click="mode = true">
          Sudah cocok
        </button>
      </div>
      <div class="books equal">
        <section v-for="(arr, i) in [bankRows, candidates]">
          <h2>{{ i ? 'Catatan usaha' : 'Mutasi bank' }}</h2>
          <button
            v-for="x in arr"
            :key="x.id"
            class="task row"
            :class="{ sel: i ? x === picked || mode : x === active }"
            @click="i ? (entry = x.id) : (bank = x.id)"
          >
            <div>
              {{ x.title }}<br /><small
                >{{ fmt(x.date) }} · {{ x.account }}</small
              >
            </div>
            <b>{{ rp(x.value) }}</b>
          </button>
          <p v-if="!arr.length" class="empty">Tidak ada data.</p>
        </section>
      </div>
      <div class="match row" v-if="active">
        <p>
          {{
            mode
              ? active.title
              : picked
                ? 'Selisih ' + rp(active.value - picked.value)
                : 'Pilih catatan dengan nominal yang sama.'
          }}
        </p>
        <button
          class="primary"
          @click="match"
          :disabled="!mode && picked?.value !== active.value"
        >
          {{ mode ? 'Batalkan pencocokan' : 'Cocokkan' }}
        </button>
      </div>
    </template>
    <div class="books reports" v-if="n === 13">
      <section>
        <button
          v-for="(r, i) in reports"
          class="option"
          :class="{ sel: i === index }"
          @click="index = i"
        >
          {{ r }}
        </button>
      </section>
      <section class="stack">
        <div class="row wrap">
          <h2>{{ title }}</h2>
          <input
            v-if="[0, 4, 5].includes(index)"
            type="month"
            v-model="month"
            aria-label="Bulan laporan"
            style="width: auto"
          />
        </div>
        <p>
          {{ db.name }} ·
          {{ [0, 4, 5].includes(index) ? month || 'Semua bulan' : fmt(day()) }}
        </p>
        <small>{{
          [
            'Perubahan kas bersih tanpa transfer antar akun.',
            'Sisa tagihan pelanggan saat ini.',
            'Sisa kewajiban kepada pemasok saat ini.',
            'Stok saat ini dikalikan harga pokok produk.',
            'Pesanan terkirim dikurangi harga pokok saat pemesanan. Transaksi kas langsung tidak dihitung.',
            'Basis kas sederhana. Pembelian stok dibebankan ketika dibayar. Modal, transfer dan penarikan dikecualikan.',
          ][index]
        }}</small>
        <div class="row line" v-for="r in report">
          {{ r[0] }}<b>{{ rp(r[1]) }}</b>
        </div>
        <div class="row sel pad">
          <h3>Total</h3>
          <h2>{{ rp(sum) }}</h2>
        </div>
      </section>
    </div>
  </div>
</template>
