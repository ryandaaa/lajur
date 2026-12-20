<script setup>
import { computed } from 'vue';
import { ChevronLeft, ChevronRight } from 'lucide-vue-next';
defineProps({ label: { type: String, required: true } });
const model = defineModel({ type: String, required: true });
const text = computed(() => {
  const [y, m] = model.value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
});
function step(n) {
  const [y, m] = model.value.split('-').map(Number);
  model.value = new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}
</script>
<template>
  <div class="month-field" role="group" :aria-label="label">
    <button
      type="button"
      class="icon"
      aria-label="Bulan sebelumnya"
      title="Bulan sebelumnya"
      @click="step(-1)"
    >
      <ChevronLeft />
    </button>
    <span>{{ text }}</span>
    <button
      type="button"
      class="icon"
      aria-label="Bulan berikutnya"
      title="Bulan berikutnya"
      @click="step(1)"
    >
      <ChevronRight />
    </button>
  </div>
</template>
