<script setup>
import { computed, ref } from 'vue';
import { day, fmt, shift, uid, log } from './model';
import { db, person } from './state';
import { go, page, rememberTab } from './ui';
import { form } from './actions';
import { ChevronLeft, ChevronRight, Plus, ArrowRight } from 'lucide-vue-next';
import Timeline from './Timeline.vue';
const date = ref(day()),
  month = computed(() => date.value.slice(0, 7)),
  q = ref('');
const days = computed(() => {
  const start = month.value + '-01';
  return Array.from({ length: 42 }, (_, i) =>
    shift(i - ((new Date(start + 'T12:00').getDay() + 6) % 7), start),
  );
});
const agenda = computed(() =>
  [
    ...db.appointments,
    ...db.orders
      .filter((o) => !o.done || o.total > o.paid)
      .map((o) => ({
        date: o.due,
        time: '',
        title: o.id + ', ' + person(o.party),
        order: o,
      })),
  ].sort((a, b) => a.time.localeCompare(b.time)),
);
function move(n) {
  const d = new Date(month.value + '-01T12:00');
  d.setMonth(d.getMonth() + n);
  date.value = day(d);
}
function add() {
  form(
    'Agenda baru',
    {
      title: ['Kegiatan', 'text'],
      date: ['Tanggal', 'date', date.value],
      time: ['Jam', 'time', '09:00'],
    },
    { op: 'appointment' },
  );
}
const events = computed(() =>
  db.events.filter((e) =>
    (e.title + ' ' + e.info + ' ' + (e.order || ''))
      .toLowerCase()
      .includes(q.value.toLowerCase()),
  ),
);
const id = ref(''),
  active = computed(
    () => events.value.find((x) => x.id === id.value) || events.value[0],
  );
const show = ref(false);
rememberTab({ date, q, id, show });
</script>
<template>
  <div class="split" :class="{ show }">
    <section v-if="page === 2" class="pad">
      <div class="bar">
        <h1>Kalender</h1>
        <button class="primary" @click="add"><Plus />Agenda</button>
      </div>
      <div class="bar">
        <h2>
          {{
            new Date(date + 'T12:00').toLocaleDateString('id-ID', {
              month: 'long',
              year: 'numeric',
            })
          }}
        </h2>
        <div class="row">
          <button aria-label="Sebelumnya" @click="move(-1)">
            <ChevronLeft /></button
          ><button @click="date = day()">Hari ini</button
          ><button aria-label="Berikutnya" @click="move(1)">
            <ChevronRight />
          </button>
        </div>
      </div>
      <div class="calendar">
        <b v-for="s in ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']">{{
          s
        }}</b>
        <button
          v-for="x in days"
          :class="{ sel: x === date, muted: !x.startsWith(month) }"
          @click="
            date = x;
            show = true;
          "
        >
          {{ +x.slice(-2)
          }}<small
            v-for="a in agenda.filter((e) => e.date === x).slice(0, 2)"
            >{{ a.title }}</small
          >
        </button>
      </div>
    </section>
    <section class="pad" v-else>
      <div class="bar"><h1>Aktivitas</h1></div>
      <input placeholder="Cari aktivitas" v-model="q" />
      <button
        class="task"
        v-for="e in events"
        :class="{ sel: e === active }"
        @click="
          id = e.id;
          show = true;
        "
      >
        <small>{{ fmt(e.date) }}<br />{{ e.time }}</small>
        <div>
          <b>{{ e.title }}</b><br />{{ e.info }}
        </div>
      </button>
    </section>
    <section class="pad stack">
      <button class="back btn" @click="show = false">Kembali</button>
      <template v-if="page === 2"
        ><h2>{{ fmt(date) }}</h2>
        <template v-for="e in agenda.filter((a) => a.date === date)"
          ><button
            v-if="e.order"
            class="sel"
            @click="go(e.order.buy ? 6 : 5, e.order.id)"
          >
            {{ e.title }}
          </button>
          <div class="line" v-else>{{ e.time }}, {{ e.title }}</div></template
        >
        <p v-if="!agenda.some((a) => a.date === date)">Belum ada agenda.</p>
        <button class="btn" @click="add">Tambah agenda</button></template
      >
      <template v-else-if="active"
        ><h2>{{ active.title }}</h2>
        <Timeline :events="[active]" />
        <p v-if="active.before != null">
          Stok {{ active.before }}
          <ArrowRight class="inline-icon" aria-hidden="true" />
          {{ active.after }}
        </p>
        <button
          class="btn"
          v-if="active.product"
          @click="go(7, active.product)"
        >
          Buka produk</button
        ><button
          v-if="active.order"
          class="btn"
          @click="go(active.order.startsWith('PO') ? 6 : 5, active.order)"
        >
          Buka {{ active.order }}
        </button></template
      >
    </section>
  </div>
</template>
