<script setup lang="ts">
import { t } from '../i18n/ui-text.mjs'
</script>

<template>
  <RouterLink :to="{name:'VRCBandDB',query:{view:'list'}}" class="band-list-link db-header-button">
    {{ t('navigation.backToBands') }}
  </RouterLink>
</template>

<style scoped>
.band-list-link{color:var(--db-link);background:var(--db-surface-white)}
.band-list-link:hover{background:var(--db-control-hover)}
</style>
