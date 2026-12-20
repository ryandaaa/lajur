<script setup>
import { computed } from 'vue';
import { modal as m, commit } from './actions';
import { db } from './state';
import { rp, shift, day } from './model';
import { X, Plus, Trash2, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import Select from './Select.vue';
const products = computed(() => db.products.map((p) => [p.id, p.name]));
const total = computed(
  () =>
    m.value?.lines?.reduce((s, l) => s + l.qty * l.price, 0) ?? 0,
);
function price(id) {
  const p = db.products.find((x) => x.id === id);
  return p ? p[m.value.buy ? 'cost' : 'price'] : 0;
}
function pickProduct(line, id) {
  line.product = id;
  line.price = price(id);
}
function addLine() {
  const id = db.products[0].id;
  m.value.lines.push({ product: id, price: price(id), qty: 1 });
}
function nudge(k, n) {
  const current = m.value.values[k];
  const from = /^\d{4}-\d\d-\d\d$/.test(current) ? current : day();
  m.value.values[k] = shift(n, from);
}
</script>
<template>
  <section v-if="m" class="pad editor" @keydown.esc="m = null">
    <form class="stack" novalidate @submit.prevent="commit">
      <div class="row">
        <h2>{{ m.title }}</h2>
        <button
          type="button"
          class="icon"
          aria-label="Tutup formulir"
          title="Tutup"
          @click="m = null"
        >
          <X />
        </button>
      </div>
      <template v-for="([title, type], k) in m.fields" :key="k">
        <div v-if="Array.isArray(type)" class="field-label">
          <span>{{ title }}</span>
          <Select
            v-model="m.values[k]"
            :options="type"
            :label="title"
          />
        </div>
        <div v-else-if="type === 'date'" class="field-label">
          <span>{{ title }}</span>
          <div class="date-field">
            <button
              type="button"
              class="icon"
              aria-label="Hari sebelumnya"
              title="Hari sebelumnya"
              @click="nudge(k, -1)"
            >
              <ChevronLeft />
            </button>
            <input
              v-model.trim="m.values[k]"
              :aria-label="title"
              placeholder="YYYY-MM-DD"
              inputmode="numeric"
              maxlength="10"
              required
            />
            <button
              type="button"
              class="icon"
              aria-label="Hari berikutnya"
              title="Hari berikutnya"
              @click="nudge(k, 1)"
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <label v-else class="field-label">
          <span>{{ title }}</span>
          <input
            v-if="type === 'number'"
            v-model="m.values[k]"
            type="number"
            min="0"
            required
          />
          <input
            v-else
            v-model.trim="m.values[k]"
            type="text"
            maxlength="100"
            :required="type !== 'optional'"
          />
        </label>
      </template>
      <template v-if="m.lines">
        <div v-for="(l, i) in m.lines" :key="i" class="line-item stack">
          <div class="field-label">
            <span>Produk</span>
            <Select
              :model-value="l.product"
              :options="products"
              :label="'Produk baris ' + (i + 1)"
              @update:modelValue="pickProduct(l, $event)"
            />
          </div>
          <div class="row line-fields">
            <label class="field-label">
              <span>Jumlah</span>
              <input v-model="l.qty" type="number" min="1" required />
            </label>
            <label class="field-label">
              <span>Harga satuan</span>
              <input v-model="l.price" type="number" min="1" required />
            </label>
            <button
              type="button"
              class="icon"
              :aria-label="'Hapus baris ' + (i + 1)"
              title="Hapus baris"
              :disabled="m.lines.length === 1"
              @click="m.lines.splice(i, 1)"
            >
              <Trash2 />
            </button>
          </div>
        </div>
        <div class="row">
          <button type="button" class="btn" @click="addLine">
            <Plus />Produk
          </button>
          <b>{{ rp(total) }}</b>
        </div>
      </template>
      <p v-if="m.error" role="alert" class="warning">{{ m.error }}</p>
      <div>
        <button class="primary">{{ m.action }}</button>
      </div>
    </form>
  </section>
</template>
