<script setup lang="ts">
import BandImage from './BandImage.vue'
import { ref, watch } from 'vue'
type Image = {url:string;source:string}|null
const props = defineProps<{photo:Image;logo:Image;layout?:string;naturalPhoto?:boolean;preview?:boolean}>()
const orientation = ref<'landscape'|'portrait'|'square'>('square')
watch(() => props.photo?.url, () => { orientation.value = 'square' })
function photoDimensions(size: {width:number;height:number}) {
  orientation.value = size.width > 0 && size.height > 0 ? (size.width > size.height ? 'landscape' : size.height > size.width ? 'portrait' : 'square') : 'square'
}
</script>
<template>
  <BandImage v-if="logo && (!layout || layout === 'separate' || !photo)" class="separate-logo" purpose="logo" :image="logo" alt="バンドロゴ"/>
  <div v-if="photo" class="artist-visual" :class="{ 'natural-landscape': naturalPhoto && orientation === 'landscape', 'mobile-natural-portrait': naturalPhoto && orientation === 'portrait' }">
    <BandImage class="profile-photo" :purpose="preview ? 'preview' : 'photo'" :image="photo" alt="アー写" @dimensions="photoDimensions"/>
    <BandImage v-if="logo && layout && layout !== 'separate'" class="overlay-logo" purpose="logo" :class="layout" :image="logo" alt="バンドロゴ"/>
  </div>
</template>
<style scoped>
.separate-logo{width:min(100%,300px);height:160px;margin:24px 0;background:transparent;align-items:flex-start}.separate-logo :deep(img){object-position:top left}.artist-visual{position:relative;isolation:isolate;margin:28px 0;aspect-ratio:16/9;background:var(--db-image-background);border-radius:var(--db-radius-surface);overflow:hidden}.profile-photo{width:100%;height:100%;min-height:0}.profile-photo :deep(img){width:100%;height:100%;object-fit:contain}.overlay-logo{position:absolute;top:16px;left:16px;z-index:1;width:clamp(100px,30%,220px);height:40%;min-height:0;background:transparent;filter:drop-shadow(0 1px 3px var(--db-logo-shadow))}.overlay-logo :deep(img){object-position:top left}.overlay-logo.top-right{left:auto;right:16px}.overlay-logo.bottom-left{top:auto;bottom:16px}.overlay-logo.bottom-right{top:auto;left:auto;bottom:16px;right:16px}.overlay-logo.top-right :deep(img){object-position:top right}.overlay-logo.bottom-left :deep(img){object-position:bottom left}.overlay-logo.bottom-right :deep(img){object-position:bottom right}@media(max-width:760px){.overlay-logo{top:10px;left:10px;width:30%}.overlay-logo.top-right{right:10px}.overlay-logo.bottom-left{bottom:10px}.overlay-logo.bottom-right{right:10px;bottom:10px}}
.artist-visual.natural-landscape{aspect-ratio:auto;background:transparent}
.natural-landscape .profile-photo{height:auto}
.natural-landscape .profile-photo :deep(img){display:block;height:auto;width:100%}
@media(max-width:760px){
.artist-visual.mobile-natural-portrait{aspect-ratio:auto;background:transparent}
.mobile-natural-portrait .profile-photo{height:auto}
.mobile-natural-portrait .profile-photo :deep(img){display:block;height:auto;width:100%}
}
</style>
