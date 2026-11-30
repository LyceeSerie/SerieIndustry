<script setup lang="ts">
import { useNativeDialog } from '../use-native-dialog';
import RegistrationIntro from './RegistrationIntro.vue';
import { t } from '../i18n/ui-text.mjs';
defineProps<{ registrationUrl:string; localPreview:boolean }>();
const {dialog,open,close,closeOutside}=useNativeDialog();
defineExpose({open});
</script>
<template>
  <dialog ref="dialog" class="registration-dialog db-modal-frame" aria-labelledby="registration-intro-title" @click="closeOutside">
    <button class="close-intro" type="button" :aria-label="t('common.close')" @click="close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    <div class="db-modal-scroll"><RegistrationIntro modal :local-preview="localPreview" :login-url="`${registrationUrl}${registrationUrl.includes('?')?'&':'?'}start=1`"/></div>
  </dialog>
</template>
<style scoped>
.registration-dialog{position:fixed;box-sizing:border-box;width:min(560px,calc(100vw - 24px));--db-modal-content-padding:0px;border:1px solid var(--db-border-divider);border-radius:var(--db-radius-dialog);background:var(--db-surface-white);color:var(--db-text)}.registration-dialog::backdrop{background:#0007}.close-intro{position:absolute;right:12px;top:12px;display:grid;place-items:center;width:36px;height:36px;padding:8px;background:var(--db-surface-white);border:0;border-radius:var(--db-radius-control);color:var(--db-text);cursor:pointer}.close-intro svg{width:20px;height:20px}.close-intro:hover{background:var(--db-control-hover)}.close-intro:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:-3px}
</style>
