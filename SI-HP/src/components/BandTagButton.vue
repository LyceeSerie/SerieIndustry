<script setup lang="ts">
import { t } from '../i18n/ui-text.mjs'
defineProps<{tag:string;selected?:boolean}>()
defineEmits<{select:[]}>()
</script>
<template><span role="button" tabindex="0" class="band-tag-button" :aria-pressed="!!selected" :aria-label="t('search.byTag',{tag})" :title="t('search.byTag',{tag})" @click="$emit('select')" @keydown.enter.prevent="$emit('select')" @keydown.space.prevent="$emit('select')">{{ tag }}</span></template>
<style scoped>
.band-tag-button{cursor:pointer;transition:background-color .12s,color .12s,border-color .12s}
@media(hover:hover){.band-tag-button:hover{background:var(--db-control-hover);border-color:var(--db-primary)}}
.band-tag-button:active,.band-tag-button[aria-pressed=true]{background:var(--db-primary);border-color:var(--db-primary);color:var(--db-surface-white)}
.band-tag-button:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}
</style>
