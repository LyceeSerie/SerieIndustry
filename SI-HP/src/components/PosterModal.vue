<script setup lang="ts">
import poster from '../assets/VBDPoster.png'
import { t } from '../i18n/ui-text.mjs'
import { useNativeDialog } from '../use-native-dialog'

const { dialog, open, close, closeOutside } = useNativeDialog()
defineExpose({ open })
</script>

<template>
  <dialog ref="dialog" class="poster-dialog db-modal-frame" :aria-label="t('poster.title')" @click="closeOutside">
    <div class="db-modal-scroll">
    <div class="poster-heading"><h2>{{ t('poster.title') }}</h2><div class="poster-heading-actions"><a class="poster-download" :href="poster" download="VBDPoster.png">{{ t('poster.download') }}</a><button type="button" :aria-label="t('common.close')" @click="close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></div>
    <img :src="poster" :alt="t('poster.title')" class="poster-image" loading="lazy">
    </div>
  </dialog>
</template>

<style scoped>
.poster-heading-actions{display:flex;align-items:center;gap:8px}.poster-download{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:36px;padding:6px 12px;border:1px solid var(--db-primary);border-radius:var(--db-radius-control);background:var(--db-primary);color:var(--db-surface-white);font-size:12px;text-decoration:none;white-space:nowrap}.poster-download:hover{background:var(--db-primary-hover)}.poster-download:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}
.poster-dialog{box-sizing:border-box;width:min(900px,calc(100vw - 24px));--db-modal-content-padding:16px;border:1px solid var(--db-border-input);border-radius:var(--db-radius-dialog);background:var(--db-surface);color:var(--db-text)}.poster-dialog::backdrop{background:var(--db-modal-backdrop)}.poster-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px}.poster-heading h2{margin:0;font-size:18px}.poster-heading button{display:grid;place-items:center;width:36px;height:36px;padding:6px;background:var(--db-surface);color:var(--db-text);border:0;border-radius:var(--db-radius-control);cursor:pointer}.poster-heading button:hover{background:var(--db-control-hover)}.poster-heading button:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:2px}.poster-heading svg{width:24px;height:24px}.poster-image{display:block;width:100%;height:auto}
</style>
