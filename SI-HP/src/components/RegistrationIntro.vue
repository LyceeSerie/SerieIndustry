<script setup lang="ts">
import { t } from '../i18n/ui-text.mjs';
import BandWordmark from './BandWordmark.vue';
import uiLinks from '../config/ui-links.json';
defineProps<{ localPreview: boolean; modal?: boolean; loginUrl?: string }>();
defineEmits<{ preview: [] }>();
</script>

<template>
  <div class="band-db registration-intro" :class="{'is-modal':modal}" :role="modal?undefined:'main'">
    <section class="intro-card" aria-labelledby="registration-intro-title">
      <a class="intro-brand-link" :href="localPreview?uiLinks.bandHome:'https://serieindustry.com'+uiLinks.bandHome" :aria-label="t('registration.backToDb')"><BandWordmark/></a>
      <h1 id="registration-intro-title">{{ t('registration.intro.title') }}</h1>
      <p class="db-multiline">{{ t('registration.intro.description') }}</p>
      <div class="login-explanation"><p class="db-multiline">{{ t('registration.intro.identity') }}</p><p class="db-multiline">{{ t('registration.intro.review') }}</p></div>
      <p class="privacy-note db-multiline">{{ t('registration.intro.cookie') }}<br><a :href="localPreview?'/#/privacy':'https://serieindustry.com/#/privacy'" target="_blank" rel="noopener noreferrer">{{ t('registration.intro.privacy') }}</a></p>
      <button v-if="localPreview&&!loginUrl" class="login-button" type="button" @click="$emit('preview')">{{ t('registration.intro.preview') }}</button>
      <a v-else class="login-button" :href="loginUrl||'/auth/login'">{{ t(localPreview?'registration.intro.preview':'registration.intro.login') }}</a>
    </section>
  </div>
</template>

<style scoped>
.intro-brand-link{display:block;width:fit-content;max-width:100%}
.registration-intro.is-modal{min-height:0;padding:0;background:transparent}.is-modal .intro-card{border:0;border-radius:0}
.registration-intro{min-height:100dvh;box-sizing:border-box;display:grid;place-items:center;padding:32px 20px;background:var(--db-background);color:var(--db-text);font-family:Arial,sans-serif}.intro-card{box-sizing:border-box;width:100%;max-width:560px;padding:32px;background:var(--db-surface-white);border:1px solid var(--db-border-divider);border-radius:var(--db-radius-dialog)}.intro-card :deep(.band-wordmark){max-width:100%}h1{font-size:22px;margin:28px 0 16px}p{line-height:1.8}.login-explanation{margin:24px 0;padding:4px 18px;border-left:3px solid var(--db-border-control)}.privacy-note{font-size:12px;color:var(--db-text-secondary)}a{color:var(--db-link)}.login-button{box-sizing:border-box;display:flex;justify-content:center;align-items:center;min-height:46px;width:100%;margin-top:24px;padding:12px 16px;border:1px solid var(--db-discord-border);border-radius:var(--db-radius-control);background:var(--db-discord-background);color:var(--db-discord-text);font:inherit;text-decoration:none;cursor:pointer}.login-button:hover{background:var(--db-discord-hover)}a:focus-visible,button:focus-visible{outline:3px solid var(--db-focus-ring);outline-offset:3px}@media(max-width:480px){.intro-card{padding:24px}.registration-intro{padding:20px 12px}}
</style>
