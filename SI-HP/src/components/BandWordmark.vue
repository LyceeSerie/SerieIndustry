<script setup lang="ts">
import wordmark from '../assets/VDBLogo.svg'
defineProps<{ header?: boolean }>()
</script>
<template><img class="band-wordmark" :class="{ 'header-wordmark': header }" :src="wordmark" alt="VR+C BAND DB." width="503.54" height="64.05"/></template>
<style scoped>
.band-wordmark{display:block;width:250px;max-width:100%;height:auto;object-fit:contain}
.header-wordmark{transform:translateY(10%)}
@media(max-width:760px){.band-wordmark{width:164px}}
@media(max-width:400px){.band-wordmark{width:132px}}
</style>
