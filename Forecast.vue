<script setup>
import { computed, ref } from 'vue';
import Select from './Select.vue';
import { db } from './state';
import { rp, shift, day, fmt } from './model';
const range = ref(14),
  hover = ref(null);
const rangeOptions = [7, 14, 30].map((n) => [n, n + ' hari']);
const points = computed(() => {
  const rows = [];
  for (let i = -range.value; i <= range.value; i++) {
    const date = shift(i);
    const balance = db.entries.reduce(
      (s, e) => (e.date <= date ? s + e.value : s),
      0,
    );
    let lo = balance,
      hi = balance;
    if (i > 0)
      for (const o of db.orders.filter((x) => x.due <= date)) {
        if (o.buy) {
          lo -= o.total - o.paid;
          hi -= o.total - o.paid;
        } else hi += o.total - o.paid;
      }
    rows.push({ date, lo, hi });
  }
  const a = rows.flatMap((p) => [p.lo, p.hi]),
    min = Math.min(...a),
    span = Math.max(1, Math.max(...a) - min);
  return rows.map((p, i) => ({
    ...p,
    x: (i * 600) / (rows.length - 1),
    l: 136 - ((p.lo - min) * 112) / span,
    h: 136 - ((p.hi - min) * 112) / span,
  }));
});
const path = (arr, k = 'l') => arr.map((p) => p.x + ',' + p[k]).join(' ');
const future = computed(() => points.value.slice(range.value));
const point = computed(
  () => points.value[hover.value ?? range.value] || points.value[range.value],
);
</script>
<template>
  <div class="forecast">
    <div class="row">
      <h2>Proyeksi kas</h2>
      <Select
        v-model="range"
        :options="rangeOptions"
        label="Rentang"
      />
    </div>
    <p>
      {{ hover === null ? 'Hari ini' : fmt(point.date) }}, {{ rp(point.lo) }}
      {{ point.lo === point.hi ? '' : ' sampai ' + rp(point.hi) }}
    </p>
    <svg
      viewBox="0 0 600 155"
      preserveAspectRatio="none"
      @pointermove="
        hover = Math.max(
          0,
          Math.min(
            2 * range,
            Math.round(
              ($event.offsetX / $event.currentTarget.clientWidth) * range * 2,
            ),
          ),
        )
      "
      @pointerleave="hover = null"
    >
      <defs>
        <linearGradient id="fog" x2="0" y2="1">
          <stop stop-color="currentColor" stop-opacity=".18" />
          <stop offset="1" stop-color="currentColor" stop-opacity=".01" />
        </linearGradient>
      </defs>
      <path
        v-for="y in [20, 60, 100, 140]"
        :d="'M0 ' + y + 'h600'"
        stroke="var(--line)"
      />
      <polygon
        :points="'0,150 ' + path(points.slice(0, range + 1)) + ' 300,150'"
        fill="url(#fog)"
      />
      <polygon
        :points="path(future) + ' ' + path([...future].reverse(), 'h')"
        fill="currentColor"
        opacity=".09"
      />
      <g fill="none" stroke="currentColor" stroke-width="2">
        <polyline :points="path(points.slice(0, range + 1))" />
        <polyline
          v-for="k in ['l', 'h']"
          :points="path(future, k)"
          stroke-dasharray="3 5"
        />
        <path
          :d="'M' + point.x + ' 0v149'"
          stroke-width="1"
          stroke-dasharray="2 3"
        />
        <circle :cx="point.x" :cy="point.l" r="4" fill="var(--paper)" />
      </g>
    </svg>
    <div class="row">
      <small>{{ fmt(points[0].date) }}</small><small>Hari ini</small
      ><small>{{ fmt(points.at(-1).date) }}</small>
    </div>
    <small
      >Rentang saldo usaha jika semua utang dibayar, dengan atau tanpa
      penerimaan piutang saat jatuh tempo.</small
    >
  </div>
</template>
