<script setup>
import { ref, computed, nextTick } from 'vue';
import { ChevronDown, Check } from 'lucide-vue-next';
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, required: true },
  label: { type: String, required: true },
});
const emit = defineEmits(['update:modelValue']);
const root = ref(),
  trigger = ref(),
  list = ref(),
  open = ref(false),
  active = ref(0);
const items = computed(() =>
  props.options.map(([value, text]) => ({ value, text })),
);
const current = computed(
  () => items.value.find((x) => x.value === props.modelValue)?.text ?? '',
);
function show() {
  active.value = Math.max(
    0,
    items.value.findIndex((x) => x.value === props.modelValue),
  );
  open.value = true;
  nextTick(() =>
    list.value?.querySelector('.active')?.scrollIntoView({ block: 'nearest' }),
  );
}
function toggle() {
  if (open.value) open.value = false;
  else show();
}
function choose(i) {
  const item = items.value[i];
  if (item) emit('update:modelValue', item.value);
  open.value = false;
  trigger.value.focus();
}
function key(e) {
  if (!open.value) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault();
      show();
    }
    return;
  }
  const last = items.value.length - 1;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    active.value = Math.min(last, active.value + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    active.value = Math.max(0, active.value - 1);
  } else if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    choose(active.value);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    open.value = false;
    trigger.value.focus();
  } else if (e.key === 'Tab') {
    open.value = false;
  }
}
function leave(e) {
  if (!root.value.contains(e.relatedTarget)) open.value = false;
}
</script>
<template>
  <div ref="root" class="select" @focusout="leave">
    <button
      ref="trigger"
      type="button"
      class="select-trigger"
      aria-haspopup="listbox"
      :aria-expanded="open"
      :aria-label="label"
      @click="toggle"
      @keydown="key"
    >
      <span>{{ current }}</span>
      <ChevronDown class="chev" aria-hidden="true" />
    </button>
    <div
      v-if="open"
      ref="list"
      class="select-list"
      role="listbox"
      :aria-label="label"
    >
      <button
        v-for="(x, i) in items"
        :key="i"
        type="button"
        role="option"
        tabindex="-1"
        :aria-selected="x.value === modelValue"
        :class="{ active: i === active, on: x.value === modelValue }"
        @mousedown.prevent
        @mouseenter="active = i"
        @click="choose(i)"
      >
        <span>{{ x.text }}</span>
        <Check v-if="x.value === modelValue" class="check-icon" aria-hidden="true" />
      </button>
    </div>
  </div>
</template>
