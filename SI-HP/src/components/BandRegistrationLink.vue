<script setup lang="ts">
import { ref } from 'vue'
import RegistrationIntroModal from './RegistrationIntroModal.vue'
import appSettings from '../config/app-settings.json'
import { t } from '../i18n/ui-text.mjs'

defineProps<{ iconOnly?: boolean }>()

const isTest = import.meta.env.MODE === 'test'
const legacyFormUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSfgMHoncY1txjJ-91hAfnznOZAOqz_0hh2KkMLwf8qz0DvKeQ/viewform?usp=header'
const registrationUrl = isTest && ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)
  ? '/VRCBandDB/register'
  : appSettings.vrcBandDb.registrationMode === 'discord' ? appSettings.vrcBandDb.registrationUrl : legacyFormUrl
const modal = ref<InstanceType<typeof RegistrationIntroModal> | null>(null)

function openRegistration(event: MouseEvent) {
  (event.currentTarget as HTMLAnchorElement).focus()
  modal.value?.open()
}
</script>

<template>
  <a class="register db-header-button db-header-button--icon-mobile" :href="registrationUrl"
    :class="{ 'register--icon-only': iconOnly }"
    aria-haspopup="dialog" :aria-label="t('navigation.registerAction')" :title="t('navigation.registerAction')"
    @click.prevent="openRegistration">
    <svg class="header-action-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5H5v15h14v-7M15 4l5 5M10 14l1-5 7-7 5 5-7 7Z"/></svg>
    <span class="header-action-label">{{ t('navigation.registerAction') }}</span>
  </a>
  <RegistrationIntroModal ref="modal" :registration-url="registrationUrl" :local-preview="isTest"/>
</template>

<style scoped>
.register{background:var(--db-primary);color:var(--db-surface-white)}
.register:hover{background:var(--db-primary-hover)}
.register:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:3px}
.register.register--icon-only{
  width:var(--db-header-button-height);
  flex:0 0 var(--db-header-button-height);
  --db-header-button-padding:0px;
}
.register--icon-only .header-action-icon{display:block;width:20px;height:20px}
.register--icon-only .header-action-label{display:none}
</style>
