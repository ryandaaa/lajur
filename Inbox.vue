<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { db, tasks, save, person } from './state';
import { day, shift, rp, fmt, log } from './model';
import { go, page, notify, rememberTab } from './ui';
import { ChevronLeft, ChevronRight, X } from 'lucide-vue-next';
import Forecast from './Forecast.vue';
import Timeline from './Timeline.vue';
import { payment, form, newOrder } from './actions';
const tab = ref(0),
  selected = ref(''),
  show = ref(false),
  closed = ref(false),
  copied = ref(''),
  late = page.value === 3;
const queue = ref(null);
const detail = ref(null);
const scroll = ref(0);
onBeforeUnmount(() => { scroll.value = queue.value.scrollTop; });
rememberTab({ tab, selected, show, closed, scroll });
onMounted(() => { queue.value.scrollTop = scroll.value; });
watch(tab, () => {
  selected.value = '';
  show.value = closed.value = false;
  queue.value.scrollTop = 0;
});
const list = computed(() =>
  tasks.value
    .filter((t) => !late || t.target === 3)
    .filter((t) =>
      tab.value === 2
        ? t.until > day()
        : !(t.until > day()) && (!tab.value || t.mine),
    ),
);
const task = computed(
  () => list.value.find((t) => t.id === selected.value) || list.value[0],
);
watch(() => task.value?.id, (x) => {
  if (!x) show.value = false;
  if (detail.value) detail.value.scrollTop = 0;
});
const o = computed(() =>
  db.orders.find((x) => x.id === (task.value?.key || task.value?.id)),
);
const product = computed(() =>
  db.products.find((x) => x.id === task.value?.id),
);
function pick(t) {
  selected.value = t.id;
  show.value = true;
  closed.value = false;
  copied.value = '';
}
function change(delta) {
  pick(
    list.value[
      (list.value.indexOf(task.value) + delta + list.value.length) %
        list.value.length
    ],
  );
}
async function set(values) {
  if (await save({ op: 'task', id: task.value.id, v: values }))
    notify('Tugas diperbarui');
}
function remind() {
  const x = o.value;
  const s =
    'Halo ' +
    person(x.party) +
    ', mohon konfirmasi pembayaran ' +
    x.id +
    ' senilai ' +
    rp(x.total - x.paid) +
    ' yang jatuh tempo ' +
    fmt(x.due) +
    '. Terima kasih.';
  copied.value = '';
  Promise.resolve()
    .then(() => navigator.clipboard.writeText(s))
    .then(() => {
      save({ op: 'remind', id: x.id });
      notify('Teks disalin. Kirim lewat aplikasi pesan.');
    })
    .catch(() => {
      copied.value = s;
    });
}
</script>
<template>
  <div class="split inbox" :class="{ show, closed: closed || !task }">
    <section ref="queue" class="pad">
      <h1>{{ late ? 'Faktur jatuh tempo' : 'Kotak masuk' }}</h1>
      <div class="switch">
        <button
          v-for="(label, i) in ['Semua', 'Ditugaskan', 'Ditunda']"
          :class="{ under: i === tab }"
          @click="tab = i"
        >
          {{ label
          }}<small v-if="i === tab" class="tag">{{ list.length }}</small>
        </button>
      </div>
      <template v-for="urgent in [true, false]">
        <template v-if="list.some((t) => !!t.urgent === urgent)">
          <h3 class="lineTitle">
            {{ urgent ? 'Mendesak' : 'Perlu diproses' }}
            <small class="tag">{{
              list.filter((t) => !!t.urgent === urgent).length
            }}</small>
          </h3>
          <button
            class="task"
            :key="t.id"
            :aria-pressed="t === task && !closed"
            v-for="t in list.filter((t) => !!t.urgent === urgent)"
            :class="{ sel: t === task && !closed }"
            @click="pick(t)"
          >
            <div>
              <b>{{ t.title }}</b><br /><small>{{ t.info }}</small>
            </div>
            <small
              v-if="t.target === 3"
              style="margin-left: auto; color: var(--warn)"
              >{{
                Math.round(
                  (Date.parse(day()) -
                    Date.parse(db.orders.find((x) => x.id === t.id).due)) /
                    86400000,
                )
              }}
              hari</small
            >
          </button>
        </template></template
      >
      <p class="empty" v-if="!list.length">Tidak ada tugas di sini.</p>
    </section>
    <section ref="detail" class="pad stack" v-if="task && !closed">
      <div class="row">
        <h1>{{ o ? person(o.party) : task.title }}</h1>
        <div class="row">
          <button
            title="Sebelumnya"
            aria-label="Tugas sebelumnya"
            @click="change(-1)"
          >
            <ChevronLeft /></button
          ><button
            title="Berikutnya"
            aria-label="Tugas berikutnya"
            @click="change(1)"
          >
            <ChevronRight /></button
          ><button
            title="Tutup detail"
            aria-label="Tutup detail"
            @click="
              closed = true;
              show = false;
            "
          >
            <X />
          </button>
        </div>
      </div>
      <template v-if="o">
        <small>{{ o.id }}</small>
        <div class="row wrap">
          <div class="big">{{ rp(o.total - o.paid) }}</div>
          <span v-if="o.due < day()" class="warning">Jatuh tempo</span>
          <button v-if="task.target === 3" class="primary" @click="remind">
            Salin pengingat</button
          ><button v-else class="primary" @click="go(task.target, o.id)">
            Proses pesanan
          </button>
        </div>
        <p class="muted">
          {{ o.buy ? 'Rencana penerimaan' : 'Jatuh tempo' }} {{ fmt(o.due) }}
        </p>
        <div class="row line" v-for="(item, i) in o.items" :key="i">
          <div>
            {{ item.name }}<br />
            <small>{{ item.qty }} pcs, {{ rp(item.price) }} per pcs</small>
          </div>
          <b>{{ rp(item.qty * item.price) }}</b>
        </div>
        <button v-if="task.target === 3" class="btn" @click="go(5, o.id)">
          Buka faktur
        </button>
        <textarea
          v-if="copied"
          class="copy"
          readonly
          aria-label="Teks pengingat"
          :value="copied"
        ></textarea>
      </template>
      <template v-else
        ><p>{{ task.info }}</p>
        <button class="primary" @click="go(task.target, task.id)">
          {{ product ? 'Periksa persediaan' : 'Cocokkan mutasi' }}
        </button></template
      >
      <div class="row wrap">
        <button class="btn" v-if="o && o.total > o.paid" @click="payment(o)">
          Catat pembayaran
        </button>
        <button @click="set({ mine: !task.mine })">
          {{ task.mine ? 'Lepas tugas' : 'Ambil tugas' }}
        </button>
        <button @click="set({ until: tab === 2 ? '' : shift(1) })">
          {{ tab === 2 ? 'Aktifkan' : 'Tunda sehari' }}
        </button>
      </div>
      <Forecast v-if="o" class="line" />
      <template v-if="product"
        ><div class="big">{{ product.stock }} pcs</div>
        <p>Batas minimum {{ product.min }} pcs</p>
        <button class="btn" @click="newOrder(true, product)">
          Pesan ulang
        </button></template
      >
      <h2 class="line">{{ o ? 'Riwayat faktur' : 'Aktivitas terkait' }}</h2>
      <Timeline
        :events="
          db.events.filter((e) =>
            o
              ? e.order === o.id
              : product
                ? e.product === product.id
                : e.title === 'Rekonsiliasi',
          )
        "
      />
    </section>
  </div>
</template>
