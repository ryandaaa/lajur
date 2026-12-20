<script setup>
import {page} from './ui'
import Operations from './Operations.vue'
</script>
<template><Operations v-if="page>=4&&page<=9"/></template>
