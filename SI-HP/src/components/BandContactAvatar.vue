<script setup lang="ts">
import BandImage from './BandImage.vue'
import type { contactProfile } from '../band-avatar'
import { t } from '../i18n/ui-text.mjs'

defineProps<{ name: string; profile: ReturnType<typeof contactProfile> }>()
</script>

<template>
  <component :is="profile ? 'a' : 'span'" class="contact-avatar"
    :href="profile?.url" :target="profile ? '_blank' : undefined"
    :rel="profile ? 'noopener noreferrer' : undefined"
    :aria-label="profile ? t('recruitment.openProfileContact', { name }) : undefined">
    <BandImage class="avatar-image" :image="profile?.avatar || null" purpose="icon" alt=""/>
  </component>
</template>

<style scoped>
.contact-avatar{display:block;width:42px;height:42px;flex:0 0 42px;border-radius:var(--db-radius-circle)}
.avatar-image{width:100%;height:100%;border-radius:inherit}
.avatar-image :deep(img){object-fit:cover}
</style>
