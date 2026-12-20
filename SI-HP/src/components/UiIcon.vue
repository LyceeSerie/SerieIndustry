<script setup lang="ts">
withDefaults(defineProps<{name?:'external'|'menu'|'check' | 'package'|'right'|'trash'|'close'|'person-entry'}>(),{name:'external'})
</script>
<template>
 <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
  <path v-if="name==='menu'" d="M4 6h16M4 12h16M4 18h16"/>
  <path v-else-if="name==='right'" d="M4 12h16m-6-6 6 6-6 6"/>
  <path v-else-if="name==='check'" d="m5 12 4 4L19 6"/>
  <path v-else-if="name==='package'" d="m12 3 9 5v9l-9 5-9-5V8l9-5Zm0 19V12M3 8l9 4 9-4M7.5 5.5l9 5V15"/>
  <path v-else-if="name==='trash'" d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7m4-7v7"/>
  <path v-else-if="name==='close'" d="m6 6 12 12M18 6 6 18"/>
  <path v-else-if="name==='person-entry'" d="M2 12h7m-3-3 3 3-3 3m6 5v-2a4 4 0 0 1 4-4h2a4 4 0 0 1 4 4v2m-2-13a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/>
  <path v-else d="M14 4h6v6m0-6L10 14M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5"/>
 </svg>
</template>
<style scoped>
.ui-icon{display:inline-block;width:1em;height:1em;flex-shrink:0;vertical-align:-.13em}
</style>
