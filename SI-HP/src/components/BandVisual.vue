<script setup lang="ts">
import BandImage from './BandImage.vue'
import { computed, ref, watch } from 'vue'
import LogoPosition from '../../../automation/discord/shared/logo-position.mjs'
import type { CroppedImage } from '../image-crop'
type Image = CroppedImage|null
const props = defineProps<{photo:Image;logo:Image;layout?:string;naturalPhoto?:boolean;preview?:boolean;position?:string;editable?:boolean;moveLabel?:string;resizeLabel?:string;rotateLabel?:string}>()
const emit = defineEmits<{position: [value: string]}>()
const frame = ref<HTMLElement>()
const frameSize = ref({width: 0,height: 0})
watch(frame, (element, _, cleanup) => {
  if (!element) return
  const observer = new ResizeObserver(([entry]) => {
    if (entry) frameSize.value = entry.contentRect
  })
  observer.observe(element)
  cleanup(() => observer.disconnect())
})
const logoRatio = ref(1)
watch(() => props.logo?.url, () => { logoRatio.value = 1 })
const coordinates = computed(() => LogoPosition.read(props.position))
const migratedLayout = computed(() => props.editable ? undefined : LogoPosition.legacyLayout(props.position))
const effectiveLayout = computed(() => migratedLayout.value || props.layout)
const placed = computed(() => Boolean(props.photo && props.logo && props.position && !migratedLayout.value))
const logoStyle = computed(() => {
  const [x,y,width,angle] = coordinates.value
  return {left: x*100+'%', top:y*100+'%', width:width*100+'%', aspectRatio:String(logoRatio.value),
    transform:'translate(-50%, -50%) rotate('+angle+'deg)'}
})
const dragPadding = ref<string>()
const headroom = computed(() => {
  if (!placed.value) return undefined
  if (dragPadding.value) return {paddingTop:dragPadding.value}
  const [,y,scale,angle] = coordinates.value
  const width = frameSize.value.width * scale
  const radians = angle * Math.PI / 180
  const halfHeight = width * (Math.abs(Math.sin(radians)) + Math.abs(Math.cos(radians))/logoRatio.value) / 2
  const needed = Math.max(0,halfHeight - y*frameSize.value.height)
  return {paddingTop: Math.ceil(Math.max(needed, props.editable ? frameSize.value.height/2 + 28 : 0))+'px'}
})
type Gesture = 'move' | 'resize' | 'rotate'
let drag: {id:number;mode:Gesture;startX:number;startY:number;centreX:number;centreY:number;width:number;height:number;values:number[]}|null = null
function begin(event:PointerEvent, mode:Gesture) {
  if (!props.editable || !frame.value || drag || event.button !== 0) return
  const rect = frame.value.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const [x,y] = coordinates.value
  drag = {id:event.pointerId,mode,startX:event.clientX,startY:event.clientY,
    centreX:rect.left+x*rect.width,centreY:rect.top+y*rect.height,
    width:rect.width,height:rect.height,values:[...coordinates.value]}
  dragPadding.value = headroom.value?.paddingTop
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
}
function move(event:PointerEvent) {
  if (!drag || drag.id !== event.pointerId) return
  const [x=0,y=0,width=.3,angle=0] = drag.values
  const dx = event.clientX-drag.startX, dy = event.clientY-drag.startY
  const fromX = drag.startX-drag.centreX, fromY = drag.startY-drag.centreY
  const toX = fromX+dx, toY = fromY+dy
  if (drag.mode==='move') emit('position',LogoPosition.writeFree([x+dx/drag.width,y+dy/drag.height,width,angle]))
  else if (drag.mode==='resize') emit('position',LogoPosition.writeFree([x,y,width*Math.hypot(toX,toY)/Math.max(1,Math.hypot(fromX,fromY)),angle]))
  else emit('position',LogoPosition.writeFree([x,y,width,angle+(Math.atan2(toY,toX)-Math.atan2(fromY,fromX))*180/Math.PI]))
}
function end(event:PointerEvent) { if (drag?.id===event.pointerId) { drag = null; dragPadding.value = undefined } }
function adjust(event:KeyboardEvent, mode:Gesture) {
  if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return
  event.preventDefault()
  event.stopPropagation()
  const [x,y,w,angle] = coordinates.value
  const direction = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1
  const horizontal = ['ArrowRight','ArrowLeft'].includes(event.key)
  emit('position',LogoPosition.writeFree(mode==='move' ? [x+(horizontal ? direction/100 : 0), y+(horizontal ? 0 : direction/100),w,angle]
    : mode==='resize' ? [x,y,w+direction/100,angle] : [x,y,w,angle+direction*5]))
}
const orientation = ref<'landscape'|'portrait'|'square'>('square')
watch(() => props.photo?.url, () => { orientation.value = 'square' })
function photoDimensions(size: {width:number;height:number}) {
  orientation.value = size.width > 0 && size.height > 0 ? (size.width > size.height ? 'landscape' : size.height > size.width ? 'portrait' : 'square') : 'square'
}
</script>
<template>
  <BandImage v-if="logo && (!photo || (!placed && (!effectiveLayout || effectiveLayout === 'separate')))" class="separate-logo" purpose="logo" :image="logo" alt="バンドロゴ"/>
  <div v-if="photo" class="artwork-stage" :class="{'artwork-stage-placed': placed}" :style="headroom">
  <div ref="frame" class="artist-visual" :class="{ 'free-placement': placed, 'natural-landscape': naturalPhoto && orientation === 'landscape', 'mobile-natural-portrait': naturalPhoto && orientation === 'portrait' }">
    <BandImage class="profile-photo" :purpose="preview ? 'preview' : 'photo'" :image="photo" alt="アー写" @dimensions="photoDimensions"/>
    <BandImage v-if="logo && !placed && effectiveLayout && effectiveLayout !== 'separate'" class="overlay-logo" purpose="logo" :class="effectiveLayout" :image="logo" alt="バンドロゴ"/>
    <div v-if="placed" class="positioned-logo" :class="{ editable }" :style="logoStyle"
      @pointermove="move" @lostpointercapture="end">
      <BandImage class="free-logo-image" purpose="logo" :image="logo" alt="バンドロゴ"
        @dimensions="size => logoRatio = size.height > 0 ? size.width/size.height : 1"/>
      <template v-if="editable">
        <button type="button" class="logo-move" :aria-label="moveLabel"
          @pointerdown="begin($event,'move')" @keydown="adjust($event,'move')"></button>
        <button type="button" class="logo-resize" :title="resizeLabel" :aria-label="resizeLabel"
          @pointerdown.stop="begin($event,'resize')" @keydown="adjust($event,'resize')"></button>
        <button type="button" class="logo-rotate" :title="rotateLabel" :aria-label="rotateLabel"
          @pointerdown.stop="begin($event,'rotate')" @keydown="adjust($event,'rotate')"></button>
      </template>
    </div>
  </div></div>
</template>
<style scoped>
.separate-logo{width:min(100%,300px);height:160px;margin:24px 0;background:transparent;align-items:flex-start}.separate-logo :deep(img){object-position:top left}.artist-visual{position:relative;isolation:isolate;margin:28px 0;aspect-ratio:16/9;background:var(--db-image-background);border-radius:var(--db-radius-surface);overflow:hidden}.profile-photo{width:100%;height:100%;min-height:0}.profile-photo :deep(img){width:100%;height:100%;object-fit:contain}.overlay-logo{position:absolute;top:16px;left:16px;z-index:1;width:clamp(100px,30%,220px);height:40%;min-height:0;background:transparent;filter:drop-shadow(0 1px 3px var(--db-logo-shadow))}.overlay-logo :deep(img){object-position:top left}.overlay-logo.top-right{left:auto;right:16px}.overlay-logo.bottom-left{top:auto;bottom:16px}.overlay-logo.bottom-right{top:auto;left:auto;bottom:16px;right:16px}.overlay-logo.top-right :deep(img){object-position:top right}.overlay-logo.bottom-left :deep(img){object-position:bottom left}.overlay-logo.bottom-right :deep(img){object-position:bottom right}@media(max-width:760px){.overlay-logo{top:10px;left:10px;width:30%}.overlay-logo.top-right{right:10px}.overlay-logo.bottom-left{bottom:10px}.overlay-logo.bottom-right{right:10px;bottom:10px}}
.artist-visual.natural-landscape{aspect-ratio:auto;background:transparent}
.natural-landscape .profile-photo{height:auto}
.natural-landscape .profile-photo :deep(.crop-window){width:100%}
.natural-landscape .profile-photo :deep(img){display:block;height:auto;width:100%}
@media(max-width:760px){
.artist-visual.mobile-natural-portrait{aspect-ratio:auto;background:transparent}
.mobile-natural-portrait .profile-photo{height:auto}
.mobile-natural-portrait .profile-photo :deep(.crop-window){width:100%}
.mobile-natural-portrait .profile-photo :deep(img){display:block;height:auto;width:100%}
}
.artwork-stage{display:contents}.artwork-stage-placed{display:flow-root}
.artist-visual.free-placement{overflow:visible}
.positioned-logo{position:absolute;z-index:1;filter:drop-shadow(0 1px 3px var(--db-logo-shadow))}
.free-logo-image :deep(.crop-window){width:100%}
.free-logo-image{width:100%;height:100%;min-height:0;background:transparent}
.positioned-logo.editable{outline:1px dashed var(--db-primary)}
.positioned-logo button{position:absolute;touch-action:none;padding:0}
.logo-move{inset:0;border:0;background:transparent;cursor:move}
.logo-resize,.logo-rotate{width:22px;height:22px;border:2px solid var(--db-primary);background:var(--db-surface-white)}
.logo-resize{right:0;bottom:0;transform:translate(50%,50%);cursor:nwse-resize}
.logo-rotate{left:50%;top:-12px;transform:translate(-50%,-100%);border-radius:50%;cursor:grab}
</style>
