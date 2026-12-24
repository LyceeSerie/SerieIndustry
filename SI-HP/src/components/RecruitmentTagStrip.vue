<script setup lang="ts">
import { ref, watch } from 'vue'
import BandOptionalTags from './BandOptionalTags.vue'
import { useDragScroll } from '../use-drag-scroll'
import { handleCalendarWheel as handleHorizontalWheel } from '../calendar-wheel.mjs'

const props = withDefaults(defineProps<{ title: string; tags: string[]; showHeading?: boolean }>(), {
  showHeading: true,
})
const pane = ref<HTMLElement | null>(null)
const moreLeft = ref(false)
const moreRight = ref(false)
useDragScroll(pane, 'x')

function updateEdges() {
  const element = pane.value
  if (!element) return
  moreLeft.value = element.scrollLeft > 1
  moreRight.value = element.scrollWidth - element.clientWidth - element.scrollLeft > 1
}

watch(pane, (element, _, onCleanup) => {
  if (!element) return
  const observer = new ResizeObserver(updateEdges)
  observer.observe(element)
  onCleanup(() => observer.disconnect())
  updateEdges()
}, { flush: 'post' })
watch(() => props.tags, updateEdges, { flush: 'post' })
</script>

<template>
  <div class="tag-strip" v-if="tags.length">
    <h3 v-if="showHeading">{{ title }}</h3>
    <div ref="pane" class="tag-strip-track" :class="{ 'more-left': moreLeft, 'more-right': moreRight }"
      @scroll="updateEdges" @wheel="handleHorizontalWheel">
      <BandOptionalTags :title="title" :tags="tags" :show-heading="false"/>
    </div>
  </div>
</template>

<style scoped>
.tag-strip{width:100%;min-width:0}
.tag-strip h3{font-size:13px;margin:12px 0 8px}
.tag-strip-track{position:relative;z-index:1;overflow-x:auto;scrollbar-width:none;user-select:none;-webkit-user-select:none}
.tag-strip-track::-webkit-scrollbar{display:none}
.tag-strip-track:is(.more-left,.more-right){
  mask-image:linear-gradient(to right,transparent,black var(--tag-fade-left,0px),black calc(100% - var(--tag-fade-right,0px)),transparent);
}
.tag-strip-track.more-left{--tag-fade-left:16px}
.tag-strip-track.more-right{--tag-fade-right:16px}
.tag-strip-track :deep(.chips){flex-wrap:nowrap;margin:0}
.tag-strip-track :deep(.chips span){white-space:nowrap;flex:none;user-select:none;-webkit-user-select:none}
@media(pointer:fine){.tag-strip-track{cursor:grab}.tag-strip-track:active{cursor:grabbing}}
</style>
