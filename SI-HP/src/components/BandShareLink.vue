<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { bandShareUrl, bandXShareUrl } from '../band-public-url.mjs'
import { t } from '../i18n/ui-text.mjs'

const props=defineProps<{bandId:string;bandName:string;localPreview?:boolean}>()
const origin=computed(()=>props.localPreview?location.origin:undefined)
const url=computed(()=>bandShareUrl(props.bandId,origin.value))
const xUrl=computed(()=>bandXShareUrl(props.bandId,props.bandName,origin.value))
const copying=ref(false),copied=ref(false),failed=ref(false),opened=ref(false)
const root=ref<HTMLElement|null>(null),trigger=ref<HTMLButtonElement|null>(null),firstLink=ref<HTMLAnchorElement|null>(null)
watch(url,()=>{copied.value=false;failed.value=false;opened.value=false})
function closeOutside(event:PointerEvent){if(event.target instanceof Node&&!root.value?.contains(event.target))opened.value=false}
function closeOnBlur(event:FocusEvent){if(!root.value?.contains(event.relatedTarget as Node|null))opened.value=false}
function escape(event:KeyboardEvent){if(event.key==='Escape'&&opened.value){event.stopPropagation();opened.value=false;trigger.value?.focus()}}
async function openWithKeyboard(){opened.value=true;await nextTick();firstLink.value?.focus()}
onMounted(()=>document.addEventListener('pointerdown',closeOutside))
onUnmounted(()=>document.removeEventListener('pointerdown',closeOutside))
async function copy(){
  if(copying.value)return
  const value=url.value
  copying.value=true
  try{
    await navigator.clipboard.writeText(value)
    if(url.value===value){copied.value=true;failed.value=false}
  }catch{
    if(url.value===value){failed.value=true;copied.value=false}
  }finally{copying.value=false}
}
</script>
<template>
  <div ref="root" class="band-share" @keydown="escape" @focusout="closeOnBlur">
    <button ref="trigger" class="share-trigger" type="button" :aria-expanded="opened" aria-controls="band-share-actions" :title="t('share.short')" @click="opened=!opened" @keydown.down.prevent="openWithKeyboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16V3m-5 5 5-5 5 5M5 13v7h14v-7"/></svg>{{ t('share.short') }}</button>
    <div v-if="opened" id="band-share-actions" class="share-panel">
      <p class="share-heading">{{ t('share.heading') }}</p>
      <nav :aria-label="t('share.heading')">
        <a ref="firstLink" :href="xUrl" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l8.2-9.4L.8 2h6.5l4.5 6.8L18.9 2ZM17.8 20h1.7L6.3 4H4.5L17.8 20Z"/></svg>{{ t('share.x') }}</a>
        <button type="button" :disabled="copying" :aria-label="t('share.copy')" @click="copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m9 15 6-6M7 17l-1 1a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0m2 10a4 4 0 0 0 6 0l5-5a4 4 0 0 0-6-6l-1 1" transform="translate(2 0) scale(.85)"/></svg>{{ t(copied?'share.copied':'share.copyShort') }}</button>
      </nav>
      <p class="share-status" role="status" aria-live="polite">{{ copied?t('share.copied'):failed?t('share.failed'):'' }}</p>
      <input v-if="failed" :value="url" readonly :aria-label="t('share.url')" @focus="($event.target as HTMLInputElement).select()">
    </div>
  </div>
</template>
<style scoped>
.band-share{position:relative;display:flex;align-items:center;margin:0;font-size:var(--db-profile-meta-font-size);color:var(--db-text)}button,a{font:inherit;color:inherit}button{cursor:pointer}button:disabled{opacity:.6;cursor:wait}.share-trigger{display:inline-flex;align-items:center;gap:5px;box-sizing:border-box;height:var(--db-profile-meta-height);padding:3px 8px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-control);background:var(--db-surface-muted);line-height:20px}.share-trigger svg{width:14px;height:14px}.share-panel{position:absolute;right:0;top:calc(100% + 6px);z-index:20;box-sizing:border-box;width:190px;max-width:calc(100vw - 32px);padding:10px 6px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-surface);background:var(--db-surface-white);box-shadow:0 4px 18px var(--db-modal-shadow)}.share-heading{margin:0 8px 6px;color:var(--db-text-muted);font-size:10px}.share-panel nav{display:grid;gap:2px}.share-panel nav a,.share-panel nav button{display:flex;align-items:center;gap:10px;box-sizing:border-box;width:100%;min-height:40px;padding:8px;border:0;border-radius:var(--db-radius-small);background:transparent;text-decoration:none;text-align:left}.share-panel nav a:hover,.share-panel nav button:hover{background:var(--db-control-hover)}.share-panel nav svg{width:18px;height:18px;flex-shrink:0}.share-status{font-size:11px;color:var(--db-text-secondary);margin:0 8px}.share-status:not(:empty){margin-top:8px}.share-panel input{box-sizing:border-box;min-width:0;width:100%;margin-top:8px;padding:8px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);color:var(--db-text);background:var(--db-surface-white)}button:focus-visible,a:focus-visible,input:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}
</style>
