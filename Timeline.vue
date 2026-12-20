<script setup>
import { fmt, rp } from './model';
defineProps(['events']);
</script>
<template>
  <div class="history">
    <template v-for="(e, i) in events" :key="e.id">
      <div v-if="e.date !== events[i - 1]?.date" class="date">
        {{ fmt(e.date) }}
      </div>
      <div class="stamp row">
        <small>{{ e.time }}</small>
        <div style="flex: 1">
          {{ e.title }}<br /><small>{{ e.info }}</small>
        </div>
        <b v-if="e.value">{{ rp(e.value) }}</b>
      </div>
    </template>
  </div>
</template>
