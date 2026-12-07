<script setup lang="ts">
import BandTagButton from './BandTagButton.vue'
defineProps<{ title: string; tags: string[]; showHeading?: boolean; searchable?:boolean; selectedTags?:string[] }>()
defineEmits<{select:[tag:string]}>()
</script>

<template>
  <template v-if="tags.length">
    <h2 v-if="showHeading !== false">{{ title }}</h2>
    <div class="chips" role="group" :aria-label="title"><template v-for="tag in tags" :key="tag"><BandTagButton v-if="searchable" :tag="tag" :selected="selectedTags?.includes(tag)" @select="$emit('select',tag)"/><span v-else>{{ tag }}</span></template></div>
  </template>
</template>

<style scoped>
.chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:20px}.chips span{font-size:11px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-tag);padding:4px 10px}
</style>
