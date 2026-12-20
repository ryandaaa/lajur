<script setup>
import { ref, watch, nextTick } from 'vue';
import { modal as m, commit } from './actions';
import { db } from './state';
import { rp } from './model';
import { X, Plus, Trash2 } from 'lucide-vue-next';
const el = ref();
watch(m, async (x) => {
  await nextTick();
  if (x) el.value.showModal();
  else el.value.close();
});
function price(id) {
  return db.products.find((p) => p.id === id)[m.value.buy ? 'cost' : 'price'];
}
</script>
<template>
  <dialog ref="el" @cancel="m = null">
    <form v-if="m" @submit.prevent="commit" class="pad stack">
      <div class="row">
        <h2>{{ m.title }}</h2>
        <button type="button" @click="m = null" aria-label="Tutup">
          <X />
        </button>
      </div>
      <label v-for="([title, type], k) in m.fields" :key="k"
        >{{ title }}
        <select v-if="Array.isArray(type)" v-model="m.values[k]">
          <option v-for="[id, name] in type" :value="id">{{ name }}</option>
        </select>
        <input
          v-else
          v-model.trim="m.values[k]"
          :type="type === 'optional' ? 'text' : type"
          :required="type !== 'optional'"
          :pattern="type === 'text' ? '.*[^ ].*' : undefined"
          :min="type === 'number' ? 0 : undefined"
          :max="type === 'number' ? 9999999999999 : undefined"
          maxlength="100"
        />
      </label>
      <template v-if="m.lines">
        <div v-for="(l, i) in m.lines" :key="i" class="line">
          <select
            aria-label="Produk"
            v-model="l.product"
            @change="l.price = price(l.product)"
          >
            <option v-for="p in db.products" :value="p.id">{{ p.name }}</option>
          </select>
          <div class="row">
            <label
              >Jumlah<input
                v-model="l.qty"
                type="number"
                min="1"
                required /></label
            ><label
              >Harga satuan<input
                v-model="l.price"
                type="number"
                min="1"
                required
            /></label>
            <button
              type="button"
              aria-label="Hapus baris"
              :disabled="m.lines.length === 1"
              @click="m.lines.splice(i, 1)"
            >
              <Trash2 />
            </button>
          </div>
        </div>
        <div class="row">
          <button
            type="button"
            @click="
              m.lines.push({
                product: db.products[0].id,
                price: price(db.products[0].id),
                qty: 1,
              })
            "
          >
            <Plus />Produk</button
          ><b>{{ rp(m.lines.reduce((s, l) => s + l.qty * l.price, 0)) }}</b>
        </div>
      </template>
      <p v-if="m.error" role="alert" class="warning">{{ m.error }}</p>
      <button class="primary">{{ m.action }}</button>
    </form>
  </dialog>
</template>
