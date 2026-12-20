<script setup>
import Finance from './Finance.vue';
import { go } from './ui';
import Inbox from './Inbox.vue';
import Daily from './Daily.vue';
import { page } from './ui';
import Operations from './Operations.vue';
</script>
<template>
  <Finance v-if="page >= 10" @open="(o) => go(o.buy ? 6 : 5, o.id)" /><Inbox
    v-if="page === 0 || page === 3"
  /><Daily v-if="page === 1 || page === 2" /><Operations
    v-if="page >= 4 && page <= 9"
  />
</template>
