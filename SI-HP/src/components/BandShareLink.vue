<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { bandShareUrl } from '../band-public-url.mjs'
import { t } from '../i18n/ui-text.mjs'

const props=defineProps<{bandId:string;localPreview?:boolean}>()
const url=computed(()=>bandShareUrl(props.bandId,props.localPreview?location.origin:undefined))
const copying=ref(false),copied=ref(false),failed=ref(false)
watch(url,()=>{copied.value=false;failed.value=false})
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
  <div class="band-share">
    <button type="button" :disabled="copying" :aria-label="t('share.copy')" :title="t('share.copy')" @click="copy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></svg>{{ t(copied?'share.copied':'share.short') }}</button>
    <span class="share-status" :class="{'share-error':failed}" role="status" aria-live="polite">{{ copied?t('share.copied'):failed?t('share.failed'):'' }}</span>
    <input v-if="failed" :value="url" readonly :aria-label="t('share.url')" @focus="($event.target as HTMLInputElement).select()">
  </div>
</template>
<style scoped>
.band-share{position:relative}.band-share button{display:inline-flex;align-items:center;gap:5px}.band-share button svg{width:14px;height:14px}.share-status:not(.share-error){position:absolute;width:1px;height:1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.share-error{position:absolute;z-index:2;right:0;top:100%;width:240px;padding:8px;background:var(--db-surface-white);border:1px solid var(--db-border-input);border-radius:var(--db-radius-control)}
.band-share{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:0}.band-share button{box-sizing:border-box;height:var(--db-profile-meta-height);padding:3px 8px;border:1px solid var(--db-border-control);border-radius:var(--db-radius-control);background:var(--db-surface-muted);color:var(--db-text);font:inherit;font-size:var(--db-profile-meta-font-size);line-height:20px;cursor:pointer}.band-share button:disabled{opacity:.6;cursor:wait}.band-share button:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}.band-share span{font-size:12px;color:var(--db-text-secondary)}.band-share input{box-sizing:border-box;flex-basis:100%;min-width:0;width:100%;padding:8px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-control);color:var(--db-text);background:var(--db-surface-white)}
</style>
