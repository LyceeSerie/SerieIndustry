<script setup lang="ts">
import UiIcon from './UiIcon.vue'
import { computed, ref, watch } from 'vue'
import { isOpaqueImage } from '../image-opacity'
import { imageDisplayUrl } from '../image-display.mjs'
import type { CroppedImage } from '../image-crop'
import type { ImagePurpose } from '../image-display.mjs'
const props = defineProps<{ image: CroppedImage | null; alt: string; compact?: boolean; blurredBackdrop?: boolean; opaqueBackdrop?: boolean; purpose?: ImagePurpose }>()
const emit = defineEmits<{ dimensions: [size: { width: number; height: number }] }>()
const slot = ref<HTMLElement>()
const available = ref({width:0,height:0})
watch(slot, (element, _, cleanup) => {
  if (!element) return
  const observer = new ResizeObserver(([entry]) => {
    if (entry) available.value = entry.contentRect
  })
  observer.observe(element)
  cleanup(() => observer.disconnect())
})
const dimensions = ref({width:0,height:0})
const cropped = computed(() => {
  if (!props.image?.crop || !dimensions.value.width || !dimensions.value.height) return null
  const [top,right,bottom,left] = props.image.crop
  return {top,left,width:(100-left-right)/100,height:(100-top-bottom)/100}
})
const visibleSize = computed(() => ({
  width: dimensions.value.width * (cropped.value?.width ?? 1),
  height: dimensions.value.height * (cropped.value?.height ?? 1),
}))
watch(visibleSize, size => { if (size.width && size.height) emit('dimensions',size) })
const cropStyle = computed(() => {
  const crop = cropped.value
  if (!crop) return undefined
  const ratio = visibleSize.value.width / visibleSize.value.height
  return {
    '--crop-fit-width': Math.min(available.value.width, available.value.height * ratio) + 'px',
    aspectRatio: String(ratio),
    '--crop-width': 100/crop.width+'%',
    '--crop-height':100/crop.height+'%',
    '--crop-left':-crop.left/crop.width+'%',
    '--crop-top':-crop.top/crop.height+'%',
  }
})
function loaded(event: Event) {
  const image = event.target as HTMLImageElement
  dimensions.value = {width:image.naturalWidth,height:image.naturalHeight}
  void checkOpacity()
}
const displayUrl = computed(() => imageDisplayUrl(props.image?.url, props.purpose || (props.compact ? 'list' : 'photo')))
const failed = ref(false)
const avatarPlaceholder = computed(() => (!props.image || failed.value) && (props.purpose === 'icon' || props.purpose === 'list' || (props.compact && !props.purpose)))
const opaque = ref(false)
const backdrop = computed(() => !props.image?.crop && (props.blurredBackdrop || (props.opaqueBackdrop && opaque.value)))
watch(() => [displayUrl.value, props.opaqueBackdrop] as const, () => { failed.value = false; opaque.value = false; dimensions.value = {width:0,height:0} })
async function checkOpacity() {
  const url = displayUrl.value
  if (!props.opaqueBackdrop || !url) return
  const result = await isOpaqueImage(url)
  if (url === displayUrl.value) opaque.value = result
}
</script>
<template>
  <div ref="slot" class="image-slot" :class="{ 'has-backdrop': backdrop && image && !failed, 'is-avatar-placeholder': avatarPlaceholder }">
    <img v-if="backdrop && image && !failed" class="image-backdrop" :src="displayUrl" alt="" aria-hidden="true" loading="lazy" draggable="false" referrerpolicy="no-referrer">
    <div v-if="image && !failed && cropped" class="crop-window" :style="cropStyle">
      <img :src="displayUrl" :alt="alt" :style="{width:'var(--crop-width)',height:'var(--crop-height)',objectFit:'fill'}" draggable="false" referrerpolicy="no-referrer" @error="failed = true">
    </div>
    <img v-else-if="image && !failed" :src="displayUrl" :alt="alt" loading="lazy" draggable="false" referrerpolicy="no-referrer" @load="loaded" @error="failed = true">
    <span v-else-if="avatarPlaceholder" class="avatar-placeholder" role="img" :aria-label="alt"/>
    <span v-else>{{ image ? `${alt}を読み込めません` : compact ? '画像なし' : `${alt}未登録` }}</span>
    <a v-if="image && failed && !compact && !avatarPlaceholder" :href="image.source" target="_blank" rel="noopener noreferrer">元の画像を開く <UiIcon/></a>
  </div>
</template>
<style scoped>
.image-slot.is-avatar-placeholder{background:transparent}.avatar-placeholder{display:block;width:75%;aspect-ratio:1;border-radius:var(--db-radius-circle);background:var(--db-avatar-background);flex-shrink:0}
.image-slot{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;overflow:hidden;background:var(--db-image-background);color:var(--db-text-image);font-size:11px;min-height:42px}.image-slot img{width:100%;height:100%;object-fit:contain;min-height:0}.image-slot a{color:var(--db-link);font-size:11px}
/* Keep the foreground uncropped; only the decorative background fills the frame. */
.image-slot.has-backdrop{position:relative;isolation:isolate}
.image-slot.has-backdrop .image-backdrop{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:blur(14px) brightness(.55);transform:scale(1.15);z-index:-1;pointer-events:none}
.image-slot.has-backdrop>img:not(.image-backdrop){position:relative;flex:0 0 100%;object-fit:contain}
.image-slot .crop-window{position:relative;overflow:hidden;flex:none;width:var(--crop-fit-width)}
.image-slot .crop-window img{position:absolute;width:var(--crop-width);height:var(--crop-height);left:var(--crop-left);top:var(--crop-top);max-width:none;max-height:none;object-fit:fill}
</style>
